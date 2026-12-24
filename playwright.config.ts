import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 3100);
// PW_CHANNEL=chrome or msedge uses a browser that is already installed instead of the one Playwright downloads.
const channel = process.env.PW_CHANNEL;
const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, channel };

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: process.env.PW_BASE_URL ?? `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  projects: [
    { name: 'desktop', testIgnore: /mobile\.spec\.ts/, use: desktop },
    // The interface without 3D in other browser engines. "npx playwright install firefox webkit" adds them. CI runs these.
    ...(process.env.PW_ENGINES ? [
      { name: 'firefox', testMatch: /(site|learn|progress|access)\.spec\.ts/, use: { ...devices['Desktop Firefox'], launchOptions: {} } },
      { name: 'webkit', testMatch: /(site|learn|progress|access)\.spec\.ts/, use: { ...devices['Desktop Safari'], launchOptions: {} } },
    ] : []),
    { name: 'mobile', testMatch: /(layout|mobile)\.spec\.ts/, use: { ...devices['Pixel 7'], channel } },
  ],
  // PW_BASE_URL tests a site that is already online instead of a local server.
  webServer: process.env.PW_BASE_URL ? undefined : { command: 'node scripts/start.mjs', port: PORT, env: { PORT: String(PORT), HOSTNAME: '127.0.0.1' }, reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
