import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests against the production build, served by the production server with the real headers (CSP) and
 * SPA fallback by scripts/serve-dist.mjs. Run `npm run build` first, then `npm run e2e`.
 */
const PORT = 4300;
const CI = Boolean(process.env['CI']);

/** Viewport-independent checks run on desktop Chrome only. */
const DESKTOP_ONLY = /(responsive|keyboard)\.spec\.ts/;

export default defineConfig({
  testDir: 'e2e/specs',
  fullyParallel: true,
  forbidOnly: CI,
  // One retry: a test that passes only on retry is reported as "flaky", not hidden. (Seen locally:
  // Firefox under heavy parallel load occasionally stalls a page.evaluate call.)
  retries: 1,
  // Firefox and WebKit are slow when every core runs a browser: leave headroom.
  workers: CI ? 2 : '50%',
  timeout: 60_000,
  reporter: CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // Opening hours and pickup slots depend on the time: tests fix the clock (see fixtures).
    timezoneId: 'UTC',
    locale: 'en-US',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] }, testIgnore: DESKTOP_ONLY },
    { name: 'mobile-safari', use: { ...devices['iPhone 14'] }, testIgnore: DESKTOP_ONLY },
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'desktop-firefox',
      use: { ...devices['Desktop Firefox'] },
      testIgnore: /responsive\.spec\.ts/,
    },
    // Microsoft Edge (Chromium) where it is installed: E2E_EDGE=1 npm run e2e -- --project=desktop-edge
    ...(process.env['E2E_EDGE']
      ? [{ name: 'desktop-edge', use: { ...devices['Desktop Edge'], channel: 'msedge' } }]
      : []),
  ],
  webServer: {
    command: `node scripts/serve-dist.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !CI,
  },
});
