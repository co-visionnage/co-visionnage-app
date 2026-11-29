import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { setDarkTheme, signInFixture } from './support/session';

async function checkLayout(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= globalThis.innerWidth + 1,
      ),
    )
    .toBe(true);
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(16, 18, 23)',
  );
}

test.beforeEach(async ({ page }) => {
  await setDarkTheme(page);
});

test('public pages and the registration dialog use the dark palette', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'ВХОД', exact: true }).click();
  await page.getByRole('button', { name: 'Регистрация', exact: true }).click();
  await expect(page.getByPlaceholder('Пароль', { exact: true })).toHaveCSS(
    'background-color',
    'rgb(27, 30, 38)',
  );
  await page.getByPlaceholder('Пароль', { exact: true }).fill('short');
  await expect(
    page.getByText('Пароль должен быть', { exact: false }),
  ).toHaveCSS('color', 'rgb(255, 147, 158)');
  await page.screenshot({ path: test.info().outputPath('registration.png') });
  for (const path of [
    '/forgot-password',
    '/reset-password',
    '/legal/privacy',
  ]) {
    await page.goto(path);
    await checkLayout(page);
  }
});

test('account, detail and empty list pages fit the viewport', async ({
  page,
}) => {
  await signInFixture(page, 'empty');
  for (const path of ['/', '/settings', '/series/ui-series']) {
    await page.goto(path);
    await checkLayout(page);
    await page.screenshot({
      path: test
        .info()
        .outputPath(`${path.replaceAll('/', '-') || 'home'}.png`),
      fullPage: true,
    });
  }
});

test('family dialogs render their empty states in dark mode', async ({
  page,
}) => {
  await signInFixture(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'ИНСТРУМЕНТЫ', exact: true }).click();
  for (const name of [
    'УЧАСТНИКИ',
    'СТАТИСТИКА',
    'АЧИВКИ',
    'ИСТОРИЯ',
    'ЖУРНАЛ',
    'ЧТО СМОТРИМ?',
    'СОВМЕСТНЫЙ ПРОСМОТР',
    'ВЫБЕРИ ЗА МЕНЯ',
    'КАЛЕНДАРЬ ЭПИЗОДОВ',
  ]) {
    await page.getByRole('button', { name, exact: true }).click();
    const dialog = page.getByRole('dialog').last();
    await expect(dialog).toBeVisible();
    await expect
      .poll(() => dialog.getByText(/^(Считаем|Загружаем)\.\.\.$/).count())
      .toBe(0);
    await checkLayout(page);
    await page.screenshot({
      path: test.info().outputPath(`${name.replaceAll('?', '')}.png`),
    });
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  }
});

for (const [button, endpoint, loading] of [
  ['АЧИВКИ', 'achievements', 'Считаем...'],
  ['СТАТИСТИКА', 'stats', 'Считаем...'],
]) {
  test(`loading and failed ${endpoint} requests can be retried`, async ({
    page,
  }) => {
    await signInFixture(page);
    const { promise: gate, resolve: release } = Promise.withResolvers<void>();
    await page.route(`**/api/family/${endpoint}?*`, async (route) => {
      await gate;
      await route.fulfill({
        status: 500,
        json: { error: 'Проверка ошибки загрузки' },
      });
    });
    await page.goto('/');
    await page
      .getByRole('button', { name: 'ИНСТРУМЕНТЫ', exact: true })
      .click();
    await page.getByRole('button', { name: button, exact: true }).click();
    await expect(page.getByText(loading, { exact: true })).toBeVisible();
    await page.screenshot({ path: test.info().outputPath('loading.png') });
    release();
    await expect(
      page.getByRole('alert').filter({ hasText: 'Проверка ошибки загрузки' }),
    ).toBeVisible();
    await page.screenshot({ path: test.info().outputPath('error.png') });
    await page.unroute(`**/api/family/${endpoint}?*`);
    await page.getByRole('button', { name: 'Попробовать снова' }).click();
    await expect(page.getByText('Проверка ошибки загрузки')).toHaveCount(0);
    await expect(page.getByText(loading, { exact: true })).toHaveCount(0);
  });
}
