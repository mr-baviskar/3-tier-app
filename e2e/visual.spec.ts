import { test, expect } from '@playwright/test';
import { seedApp, seedDemoSession, trackConsoleErrors, expectNoConsoleErrors } from './helpers';

const ROUTES = ['/', '/topology', '/modules', '/environments', '/source', '/docs'] as const;

function slug(path: string) {
  return path === '/' ? 'console' : path.slice(1).replace(/\//g, '-');
}

/**
 * Visual smoke: capture a full-page screenshot of every route on both the
 * desktop and mobile projects and assert the page rendered cleanly. The PNGs
 * are written to the Playwright output dir and uploaded as CI artifacts.
 */
test.describe('Visual smoke', () => {
  for (const path of ROUTES) {
    test(`screenshot ${path}`, async ({ page }, testInfo) => {
      await seedApp(page);
      await seedDemoSession(page);
      const errors = trackConsoleErrors(page);

      await page.goto(path);
      // The page header is the first level-1 heading; guide markdown may add more
      // (# headings on /docs), so scope to the first one instead of assuming one.
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      await page.waitForLoadState('networkidle');

      await page.screenshot({
        path: testInfo.outputPath(`${slug(path)}-${testInfo.project.name}.png`),
        fullPage: true,
        animations: 'disabled',
      });

      expectNoConsoleErrors(errors);
    });
  }
});
