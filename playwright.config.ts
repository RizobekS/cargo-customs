import { defineConfig } from '@playwright/test';

const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) throw new Error('Set TEST_DATABASE_URL to a dedicated PostgreSQL test database before running Playwright.');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure'
  },
  webServer: {
    command: `npm run db:migrate && npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/ru`,
    env: {DATABASE_URL: testDatabaseUrl, LEADS_WEBHOOK_URL: ''},
    reuseExistingServer: false,
    timeout: 120_000
  }
});
