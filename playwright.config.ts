import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4300',
    locale: 'it-IT',
    geolocation: { latitude: 45.0703, longitude: 7.6869 },
    permissions: ['geolocation'],
    trace: 'retain-on-failure',
    // Requests are mocked per test; the service worker would answer from its cache instead.
    serviceWorkers: 'block',
    // Lets the suite run where Playwright cannot download its own browser.
    launchOptions: process.env['PW_CHROMIUM'] ? { executablePath: process.env['PW_CHROMIUM'] } : {},
  },
  expect: {
    // Small rendering differences between machines are not regressions.
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, threshold: 0.2 },
  },
  snapshotPathTemplate: '{testDir}/visual/__screenshots__/{arg}{ext}',
  projects: [
    { name: 'mobile', testIgnore: /visual/, use: { ...devices['Pixel 7'] } },
    { name: 'desktop', testIgnore: /visual/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    {
      name: 'visual',
      testMatch: /visual\/.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 800, height: 600 }, baseURL: 'http://localhost:4301' },
    },
  ],
  webServer: [
    {
      command: 'node e2e/serve.mjs dist/pieno/browser 4300',
      url: 'http://localhost:4300',
      reuseExistingServer: !process.env['CI'],
    },
    {
      command: 'node e2e/serve.mjs dist/storybook 4301',
      url: 'http://localhost:4301/iframe.html',
      reuseExistingServer: !process.env['CI'],
    },
  ],
});
