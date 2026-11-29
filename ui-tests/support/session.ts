import type { Page } from '@playwright/test';

export async function signInFixture(page: Page, scenario = 'default') {
  const url = `http://localhost:${process.env.UI_PORT ?? '3434'}`;
  await page.context().addCookies([
    { name: 'ui-session', value: `${Date.now()}-${Math.random()}`, url },
    { name: 'ui-scenario', value: scenario, url },
  ]);
}

export async function setDarkTheme(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'notre-cinema-ui-preferences',
      JSON.stringify({
        theme: 'dark',
        soundsEnabled: false,
        confettiEnabled: false,
      }),
    );
  });
}
