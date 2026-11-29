import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { signInFixture } from './support/session';

test('rapid clicks keep starting real audio playback', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit' && process.platform === 'win32',
    'Windows WebKit does not provide working audio; Linux CI covers playback.',
  );
  await trackAudio(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'ВХОД', exact: true }).click();
  for (let index = 0; index < 30; index++) {
    if (index % 5 === 0) {
      await page.getByRole('button', { name: 'Close', exact: true }).click();
      await page.getByRole('button', { name: 'ВХОД', exact: true }).click();
    }
    await page
      .getByRole('button', { name: 'Регистрация', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Войти', exact: true })
      .first()
      .click();
  }
  const readState = () =>
    page.evaluate(
      () =>
        (
          globalThis as unknown as {
            audioState: {
              started: number;
              rejected: string[];
              contexts: number;
              decoded: number;
              ended: number;
            };
          }
        ).audioState,
    );
  await expect
    .poll(
      async () => {
        const state = await readState();
        return state.started;
      },
      {
        message: JSON.stringify(await readState()),
      },
    )
    .toBeGreaterThan(20);
  const before = await readState();
  await page.getByRole('button', { name: 'Регистрация', exact: true }).click();
  await expect
    .poll(async () => {
      const state = await readState();
      return state.started;
    })
    .toBeGreaterThan(before.started);
  const after = await readState();
  expect(after.contexts).toBe(1);
  expect(after.decoded).toBe(1);
  expect(after.rejected.filter((name) => name !== 'AbortError')).toEqual([]);
});

async function trackAudio(page: Page) {
  await page.addInitScript(() => {
    const audioState = {
      started: 0,
      ended: 0,
      decoded: 0,
      contexts: 0,
      rejected: [] as string[],
    };
    Object.assign(globalThis, { audioState });
    globalThis.AudioContext = new Proxy(globalThis.AudioContext, {
      construct(target, argumentsList) {
        const context = Reflect.construct(
          target,
          argumentsList,
        ) as AudioContext;
        audioState.contexts++;
        const decode = context.decodeAudioData.bind(context);
        context.decodeAudioData = async (data) => {
          try {
            const buffer = await decode(data);
            audioState.decoded++;
            return buffer;
          } catch (error) {
            audioState.rejected.push((error as Error).name);
            throw error;
          }
        };
        const createSource = context.createBufferSource.bind(context);
        context.createBufferSource = () => {
          const source = createSource();
          const start = source.start.bind(source);
          source.start = (...arguments_) => {
            start(...arguments_);
            audioState.started++;
          };
          source.addEventListener('ended', () => {
            audioState.ended++;
          });
          return source;
        };
        return context;
      },
    });
  });
}

test('genre, year and rating filters start audio when opened', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit' && process.platform === 'win32',
    'Linux CI covers WebKit audio.',
  );
  await trackAudio(page);
  await signInFixture(page);
  await page.goto('/');
  const started = () =>
    page.evaluate(
      () =>
        (globalThis as unknown as { audioState: { started: number } })
          .audioState.started,
    );
  const filters = page.getByRole('combobox');
  await expect(filters).toHaveCount(3);
  for (let index = 0; index < 3; index++) {
    const before = await started();
    await filters.nth(index).click();
    await expect.poll(started).toBeGreaterThan(before);
    await page.keyboard.press('Escape');
  }
});
