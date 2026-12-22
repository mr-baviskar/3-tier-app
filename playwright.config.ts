import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 4300);
const baseURL = `http://127.0.0.1:${PORT}`;

/**
 * The responsive matrix (phones, tablet, foldable, desktop) only runs the
 * layout/overflow spec — everything else is a functional spec that assumes a
 * pointer and the desktop table layout. The two desktop projects run the whole
 * suite, so every flow is exercised and every device still gets its overflow
 * guard.
 */
const MATRIX = /responsive\.spec\.ts/;

/**
 * End-to-end configuration. A single Express process serves both the built SPA
 * and the /api routes, mirroring the Vercel deployment, so every flow can be
 * exercised against the real stack with no mocks.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }], ['list']]
    : [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  expect: { timeout: 8_000 },
  outputDir: 'test-results',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    colorScheme: 'dark',
  },
  projects: [
    // Desktop: full suite.
    {
      name: 'desktop-1280',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-1920',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } },
    },
    // Device matrix: responsive/overflow guard only.
    { name: 'iphone-se', use: { ...devices['iPhone SE'] }, testMatch: MATRIX },
    { name: 'iphone-14', use: { ...devices['iPhone 14'] }, testMatch: MATRIX },
    { name: 'pixel-7', use: { ...devices['Pixel 7'] }, testMatch: MATRIX },
    { name: 'ipad', use: { ...devices['iPad (gen 7)'] }, testMatch: MATRIX },
    { name: 'ipad-landscape', use: { ...devices['iPad (gen 7) landscape'] }, testMatch: MATRIX },
    {
      name: 'galaxy-fold',
      use: { ...devices['Galaxy Fold'] },
      testMatch: MATRIX,
    },
  ],
  webServer: {
    // NODE_ENV=production mirrors the Vercel deployment. The rate limiter is kept
    // on but its ceiling is raised because every parallel test shares one source
    // IP (127.0.0.1); the real per-user request rate stays far below the default.
    command: `npm run build && PORT=${PORT} NODE_ENV=production RATE_LIMIT_MAX=10000 node src/app/index.js`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
