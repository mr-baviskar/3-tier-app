import { test, expect } from '@playwright/test';
import { seedApp, seedDemoSession, gotoApp } from './helpers';

test.describe('API sandbox', () => {
  // The console shell is gated; start each test signed in.
  test.beforeEach(async ({ page }) => {
    await seedApp(page);
    await seedDemoSession(page);
  });

  test('starts empty with an honest, actionable prompt', async ({ page }) => {
    await gotoApp(page, '/source');

    await expect(page.getByRole('heading', { level: 3, name: 'API sandbox' })).toBeVisible();
    await expect(page.getByText('Nothing saved yet.', { exact: false })).toBeVisible();
  });

  test('saves, lists and deletes a request', async ({ page }) => {
    await gotoApp(page, '/source');

    await page.getByLabel('Request URL').fill('https://example.com/api/health');
    await page.getByRole('button', { name: 'Save request' }).click();

    await expect(
      page.getByRole('button', { name: 'Delete saved request https://example.com/api/health' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Delete saved request https://example.com/api/health' }).click();
    await expect(page.getByText('Nothing saved yet.', { exact: false })).toBeVisible();
  });
});
