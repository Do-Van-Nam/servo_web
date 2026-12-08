import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.WEB_PORT ?? 3000);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

/**
 * End-to-end tests run against a built web app (`next start`) talking to a running API
 * seeded with `pnpm db:seed`. In CI the API and web are started by the workflow, so the
 * web server below is reused when already listening.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    // Specs assert Vietnamese copy (default locale); without this, next-intl detects the
    // browser's en-US Accept-Language and redirects to /en.
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], locale: 'vi-VN' } },
    { name: 'mobile', use: { ...devices['Pixel 7'], locale: 'vi-VN' } },
  ],
  webServer: {
    command: 'pnpm start',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
