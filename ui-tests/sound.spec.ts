import { expect, test } from '@playwright/test';

test('rapid clicks keep starting real audio playback', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit' && process.platform === 'win32',
    'Windows WebKit rejects MP3 playback; Linux CI covers it.',
  );
  await page.addInitScript(() => {
    const audioState = {
      attempts: 0,
      started: 0,
      rejected: [] as string[],
      allocated: 0,
    };
    Object.assign(globalThis, { audioState });
    globalThis.Audio = new Proxy(globalThis.Audio, {
      construct(target, argumentsList) {
        const audio = Reflect.construct(
          target,
          argumentsList,
        ) as HTMLAudioElement;
        audioState.allocated++;
        const play = audio.play.bind(audio);
        audio.play = async () => {
          audioState.attempts++;
          try {
            await play();
            audioState.started++;
          } catch (error) {
            audioState.rejected.push((error as Error).name);
            throw error;
          }
        };
        return audio;
      },
    });
  });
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
              attempts: number;
              started: number;
              rejected: string[];
              allocated: number;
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
  expect(after.attempts).toBeGreaterThan(50);
  expect(after.allocated).toBe(3);
  expect(after.rejected.filter((name) => name !== 'AbortError')).toEqual([]);
});
