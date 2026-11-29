import { expect, test } from '@playwright/test';

import { signInFixture } from './support/session';

for (const theme of ['minimal', 'dark']) {
  test(`${theme} uses aligned controls and simplified family tools`, async ({
    page,
  }) => {
    await signInFixture(page);
    await page.addInitScript(
      (value) =>
        localStorage.setItem(
          'notre-cinema-ui-preferences',
          JSON.stringify({
            theme: value,
            soundsEnabled: false,
            confettiEnabled: false,
          }),
        ),
      theme,
    );
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const tabColors = await page
      .getByRole('tab')
      .evaluateAll((tabs) =>
        tabs.map((tab) => getComputedStyle(tab).backgroundColor),
      );
    expect(tabColors[0]).not.toBe(tabColors[1]);
    const add = page.getByRole('button', { name: 'ДОБАВИТЬ СЕРИАЛ!' });
    await add.scrollIntoViewIfNeeded();
    const box = await add.boundingBox();
    expect(box).toBeTruthy();
    const point = { x: box!.x + 3, y: box!.y + box!.height / 2 };
    await expect
      .poll(() =>
        add.evaluate(
          (element, position) =>
            element.contains(document.elementFromPoint(position.x, position.y)),
          point,
        ),
      )
      .toBe(true);
    await page.mouse.click(point.x, point.y);
    await expect(page.getByPlaceholder('ВВЕДИ НАЗВАНИЕ')).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(
      page.getByTestId('series-card').getByText('ПРИКЛЮЧЕНИЯ', { exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole('button', { name: 'ИНСТРУМЕНТЫ', exact: true })
      .click();
    for (const name of ['ЖУРНАЛ', 'ЧТО СМОТРИМ?', 'СОВМЕСТНЫЙ ПРОСМОТР'])
      await expect(page.getByRole('button', { name, exact: true })).toHaveCount(
        0,
      );
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('button', { name: 'ОБСУДИТЬ' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Настройки интерфейса' }).click();
    await expect(
      page.getByRole('button', { name: 'Настроить', exact: true }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.screenshot({
      path: test.info().outputPath(`${theme}-catalog.png`),
      fullPage: true,
    });
    await page.goto('/settings');
    await expect(
      page.getByRole('button', { name: 'Настроить', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.screenshot({
      path: test.info().outputPath(`${theme}-account.png`),
      fullPage: true,
    });
  });
}

test('custom cursor is optional, persists and keeps the button edge clickable', async ({
  page,
  isMobile,
}) => {
  await signInFixture(page);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-cursor', 'system');
  await page.getByRole('button', { name: 'Настройки интерфейса' }).click();
  await page.getByText('Фирменный курсор', { exact: true }).click();
  await expect(page.getByLabel('Фирменный курсор')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-cursor', 'custom');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-cursor', 'custom');
  const add = page.getByRole('button', { name: 'ДОБАВИТЬ СЕРИАЛ!' });
  if (!isMobile) await expect(add).toHaveCSS('cursor', /2 2, pointer/);
  await add.scrollIntoViewIfNeeded();
  const box = await add.boundingBox();
  await page.mouse.click(box!.x + 3, box!.y + box!.height / 2);
  await expect(page.getByPlaceholder('ВВЕДИ НАЗВАНИЕ')).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Настройки интерфейса' }).click();
  await page.getByText('Фирменный курсор', { exact: true }).click();
  await expect(page.getByLabel('Фирменный курсор')).not.toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-cursor', 'system');
});
