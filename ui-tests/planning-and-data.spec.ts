import { expect, test } from '@playwright/test';

import { setDarkTheme, signInFixture } from './support/session';

test('calendar selection and account data controls work at every viewport', async ({
  page,
}) => {
  await signInFixture(page);
  await setDarkTheme(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'ИНСТРУМЕНТЫ', exact: true }).click();
  await page
    .getByRole('button', { name: 'СОВМЕСТНЫЙ ПРОСМОТР', exact: true })
    .click();
  await page.getByPlaceholder('Название встречи').fill('Вечер кино');
  await page.getByRole('button', { name: 'Завтра', exact: true }).click();
  await page.getByLabel('Время просмотра').fill('21:15');
  await page
    .getByRole('button', { name: 'Запланировать', exact: true })
    .click();
  await expect(page.getByText('Вечер кино', { exact: true })).toBeVisible();
  await page.goto('/settings');
  const download = page.locator('a[href="/api/v1/export/data?format=json"]');
  await expect(download).not.toBeVisible();
  await page
    .getByText('Данные и управление аккаунтом', { exact: true })
    .click();
  await expect(download).toBeVisible();
  await page
    .getByRole('button', { name: 'Удалить аккаунт', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Да, удалить навсегда' }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Отмена', exact: true }).click();
});

test('poster failures show a fallback and recover on reload', async ({
  page,
}) => {
  await signInFixture(page);
  await page.goto('/');
  const poster = page.getByRole('img', { name: 'Тестовый фильм', exact: true });
  await page
    .getByText('Тестовый фильм'.toUpperCase(), { exact: true })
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
    .getByText('Тестовый фильм'.toUpperCase(), { exact: true })
    .scrollIntoViewIfNeeded();
  await expect(poster).toHaveCount(0);
  await expect(page.getByText('Т', { exact: true })).toBeVisible();
  await page.unroute('**/_next/image?*');
  await page.reload();
  await page
    .getByText('Тестовый фильм'.toUpperCase(), { exact: true })
    .scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      poster.evaluate(
        (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
      ),
    )
    .toBe(true);
});

test('adding a series opens its form', async ({ page }) => {
  await signInFixture(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'ДОБАВИТЬ СЕРИАЛ!' }).click();
  await expect(page.getByPlaceholder('ВВЕДИ НАЗВАНИЕ')).toBeVisible();
});
