import { test, expect } from '@playwright/test';
import { seedApp, seedDemoSession, gotoApp } from './helpers';

test.describe('Command palette and shortcuts', () => {
  // The console shell is gated; start each test signed in.
  test.beforeEach(async ({ page }) => {
    await seedApp(page);
    await seedDemoSession(page);
  });

  test('opens with Ctrl/Cmd+K and jumps to a page', async ({ page }) => {
    await gotoApp(page);

    await page.keyboard.press('ControlOrMeta+k');
    const palette = page.getByRole('dialog', { name: 'Command palette' });
    await expect(palette).toBeVisible();

    await palette.getByPlaceholder('Search pages, modules, docs, actions…').fill('environments');
    // Wait until cmdk has marked the filtered item as selected before confirming,
    // otherwise Enter can land before the list re-renders and select nothing.
    const environments = palette.getByRole('option', { name: /Environments/ });
    await expect(environments).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/environments$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Multi-Environment Dashboard' })).toBeVisible();
  });

  test('can be opened from the topbar search button', async ({ page }) => {
    await gotoApp(page);

    await page.getByRole('button', { name: 'Open command palette' }).click();
    await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
  });

  test('shows the empty state for a query with no matches', async ({ page }) => {
    await gotoApp(page);
    await page.keyboard.press('ControlOrMeta+k');
    await page.getByPlaceholder('Search pages, modules, docs, actions…').fill('zzzznomatch');
    await expect(page.getByText(/No results for/i)).toBeVisible();
  });

  test('keyboard shortcuts overlay opens with ?', async ({ page }) => {
    await gotoApp(page);
    await page.locator('body').click({ position: { x: 5, y: 400 } });
    await page.keyboard.press('?');
    await expect(page.getByText('Keyboard shortcuts', { exact: true })).toBeVisible();
    await expect(page.getByText('Open command palette')).toBeVisible();
  });

  test('g-then-key navigation moves to modules', async ({ page }) => {
    await gotoApp(page);
    await page.locator('body').click({ position: { x: 5, y: 400 } });
    await page.keyboard.press('g');
    await page.keyboard.press('m');
    await expect(page).toHaveURL(/\/modules$/);
  });
});
