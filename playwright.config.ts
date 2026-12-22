import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    // Vercel's runtime can't require() ESM-only packages but plain Node can, so turn that off here
    // to catch ERR_REQUIRE_ESM before it reaches production.
    command:
      'yarn build && node --no-experimental-require-module node_modules/next/dist/bin/next start -p 3100',
    // Wait for the port, not a healthy page: a crashing site should fail the tests, not time out.
    port: 3100,
    reuseExistingServer: !process.env.CI,
    timeout: 300 * 1000,
    stdout: 'pipe',
  },
});
