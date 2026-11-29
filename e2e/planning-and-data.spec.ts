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
  return (await response.json()) as { id: string };
}

test('a watch event preserves the selected local date and time after reload', async ({
  page,
}) => {
  const family = await createFamily(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'ИНСТРУМЕНТЫ', exact: true }).click();
  await page
    .getByRole('button', { name: 'СОВМЕСТНЫЙ ПРОСМОТР', exact: true })
    .click();
  const title = `Совместный сеанс ${Date.now()}`;
  await page.getByPlaceholder('Название встречи').fill(title);
  await page.getByRole('button', { name: 'Завтра', exact: true }).click();
  await page.getByLabel('Время просмотра').fill('21:15');
  const expected = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    date.setHours(21, 15, 0, 0);
    return date.toISOString();
  });
  await page
    .getByRole('button', { name: 'Запланировать', exact: true })
    .click();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  const response = await page.request.get(
    `/api/v1/families/${family.id}/events`,
  );
  expect(response.ok()).toBe(true);
  const events = (await response.json()) as {
    title: string;
    scheduledAt: string;
  }[];
  const saved = events.find((event) => event.title === title);
  expect(new Date(saved!.scheduledAt).toISOString()).toBe(expected);
  await page.reload();
  await page.getByRole('button', { name: 'ИНСТРУМЕНТЫ', exact: true }).click();
  await page
    .getByRole('button', { name: 'СОВМЕСТНЫЙ ПРОСМОТР', exact: true })
    .click();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
});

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
