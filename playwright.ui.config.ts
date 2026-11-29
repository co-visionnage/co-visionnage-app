import { defineConfig, devices } from '@playwright/test';

const port = process.env.UI_PORT ?? '3434';
const apiPort = process.env.UI_API_PORT ?? '18481';
export default defineConfig({
  testDir: './ui-tests',
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'android',
      use: { ...devices['Pixel 7'], browserName: 'chromium' },
    },
    { name: 'webkit', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
  ],
  webServer: [
    {
      command: 'node ui-tests/support/api.mjs',
      url: `http://127.0.0.1:${apiPort}/healthz`,
      env: { UI_API_PORT: apiPort },
    },
    {
      command: `pnpm exec next build --webpack && pnpm exec next start -p ${port}`,
      url: `http://localhost:${port}`,
      env: {
        API_URL: `http://127.0.0.1:${apiPort}`,
        UI_TEST: '1',
        NEXT_TELEMETRY_DISABLED: '1',
      },
      timeout: 180_000,
    },
  ],
});
