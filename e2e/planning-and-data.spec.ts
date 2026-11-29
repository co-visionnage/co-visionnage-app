import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { registerThroughApi, uniqueEmail } from './support/users';

test.use({ timezoneId: 'Europe/Moscow', serviceWorkers: 'block' });

async function createFamily(page: Page) {
  await registerThroughApi(page, {
    email: uniqueEmail('e2e-planning'),
    name: 'E2E Planning',
  });
  const response = await page.request.post('/api/v1/families', {
    data: { name: `Planning ${Date.now()}` },
  });
  expect(response.status()).toBe(201);
  return (await response.json()) as { id: string; inviteCode: string };
}

test('account data controls stay collapsed and export remains available', async ({
  page,
}) => {
  await registerThroughApi(page, {
    email: uniqueEmail('e2e-data'),
    name: 'E2E Data',
  });
  await page.goto('/settings');
  const download = page.locator('a[href="/api/v1/export/data?format=json"]');
  await expect(download).not.toBeVisible();
  await page
    .getByText('Данные и управление аккаунтом', { exact: true })
    .click();
  await expect(download).toBeVisible();
  const response = await page.request.get('/api/v1/export/data?format=json');
  expect(response.ok()).toBe(true);
  expect(await response.json()).toBeTruthy();
  await page
    .getByRole('button', { name: 'Удалить аккаунт', exact: true })
    .click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Да, удалить навсегда' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Отмена', exact: true }).click();
  await expect(page.getByRole('alertdialog')).not.toBeVisible();
});

test('poster optimization works and a failed image can recover on reload', async ({
  page,
}) => {
  const family = await createFamily(page);
  const title = `Загрузка постера ${Date.now()}`;
  const created = await page.request.post(
    `/api/v1/families/${family.id}/series`,
    {
      data: {
        title,
        genres: [],
        mediaType: 'movie',
        status: 'to-watch',
        imageUrl: '/icons/android-chrome-192x192.png',
      },
    },
  );
  expect(created.status()).toBe(201);
  const optimized = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/_next/image' && response.ok(),
  );
  await page.goto('/');
  await optimized;
  const poster = page.getByRole('img', { name: title, exact: true });
  await page
    .getByText(title.toUpperCase(), { exact: true })
    .scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      poster.evaluate(
        (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
      ),
    )
    .toBe(true);
  await page.route('**/_next/image?*', (route) =>
    route.fulfill({ status: 502, body: 'Unavailable' }),
  );
  await page.reload();
  await page
    .getByText(title.toUpperCase(), { exact: true })
    .scrollIntoViewIfNeeded();
  await expect(poster).toHaveCount(0);
  await expect(page.getByText('З', { exact: true })).toBeVisible();
  await page.unroute('**/_next/image?*');
  await page.reload();
  await page
    .getByText(title.toUpperCase(), { exact: true })
    .scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      poster.evaluate(
        (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
      ),
    )
    .toBe(true);
});

test('watching and returning to plans update both family members and show reviews', async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  const family = await createFamily(page);
  const title = `Family watch ${Date.now()}`;
  const response = await page.request.post(
    `/api/v1/families/${family.id}/series`,
    {
      data: {
        title,
        genres: ['Драма', 'Комедия', 'Фантастика'],
        mediaType: 'movie',
      },
    },
  );
  expect(response.status()).toBe(201);
  const item = (await response.json()) as { id: string };
  const member = await browser.newPage();
  try {
    await registerThroughApi(member, {
      email: uniqueEmail('e2e-member-review'),
      name: 'E2E Member',
    });
    const joined = await member.request.post('/api/v1/families/join', {
      data: { inviteCode: family.inviteCode },
    });
    expect(joined.ok()).toBe(true);
    await member.goto('/');
    await page.goto('/');
    await page
      .getByRole('button', { name: 'ПРОСМОТРЕЛИ!', exact: true })
      .click();
    await page.getByPlaceholder('ЧТО ДУМАЕТЕ?').fill('Отзыв первого участника');
    await page
      .getByRole('button', { name: 'СОХРАНИТЬ В ИСТОРИЮ!', exact: true })
      .click();
    await page.getByRole('tab', { name: /СМОТРЕЛИ/ }).click();
    await member.getByRole('tab', { name: /СМОТРЕЛИ/ }).click();
    await expect(
      member.getByText('Отзыв первого участника', { exact: true }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      member.getByText('E2E Planning', { exact: false }).last(),
    ).toBeVisible();
    const review = await member.request.patch(`/api/v1/series/${item.id}`, {
      data: { rating: 3, comment: 'Отзыв второго участника' },
    });
    expect(review.ok()).toBe(true);
    await expect(
      page.getByText('Отзыв второго участника', { exact: true }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByText('Отзыв первого участника', { exact: true }),
    ).toBeVisible();
    await member
      .getByRole('button', { name: 'ВЕРНУТЬ В ПЛАНЫ', exact: true })
      .click();
    await page.getByRole('tab', { name: /ХОТИМ/ }).click();
    await expect(
      page.getByText(title.toUpperCase(), { exact: true }),
    ).toBeVisible({ timeout: 15_000 });
  } finally {
    await member.context().close();
  }
});
