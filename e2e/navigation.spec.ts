import { test, expect } from '@playwright/test';
import { seedApp, seedDemoSession, trackConsoleErrors, expectNoConsoleErrors } from './helpers';

const ROUTES: { path: string; heading: string }[] = [
  { path: '/', heading: 'Console' },
  { path: '/topology', heading: 'Topology' },
  { path: '/modules', heading: 'Terraform Modules Visualizer' },
  { path: '/environments', heading: 'Multi-Environment Dashboard' },
  { path: '/source', heading: 'Source & API Sandbox' },
  { path: '/docs', heading: 'Documentation & Knowledge Base' },
  { path: '/manual', heading: 'User Manual' },
];

test.describe('Routing and layout', () => {
  // The console is gated: every route below requires a signed-in session.
  test.beforeEach(async ({ page }) => {
    await seedApp(page);
    await seedDemoSession(page);
  });

  for (const route of ROUTES) {
    test(`renders ${route.path} with the correct heading and no console errors`, async ({ page }) => {
      const errors = trackConsoleErrors(page);

      await page.goto(route.path);
      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible();

      expectNoConsoleErrors(errors);
    });
  }

  test('deep-link into a guide survives a reload', async ({ page }) => {
    await page.goto('/docs?doc=architecture');
    await expect(page.getByRole('heading', { level: 1, name: 'Documentation & Knowledge Base' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Documentation & Knowledge Base' })).toBeVisible();
  });

  test('unknown route shows the 404 page from inside the console shell', async ({ page }) => {
    const response = await page.goto('/this/route/does-not-exist');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  });

  test('primary navigation links move between sections', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Console' })).toBeVisible();

    await page.getByRole('link', { name: 'Modules', exact: true }).click();
    await expect(page).toHaveURL(/\/modules$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Terraform Modules Visualizer' })).toBeVisible();

    await page.getByRole('link', { name: 'Docs', exact: true }).click();
    await expect(page).toHaveURL(/\/docs$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Documentation & Knowledge Base' })).toBeVisible();
  });
});

test.describe('Theme', () => {
  test('the account menu switches the theme and it persists', async ({ page }) => {
    await seedApp(page, { theme: 'light' });
    await seedDemoSession(page);
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');

    // Theme lives inside the account drawer so the console header stays minimal.
    await page.getByRole('button', { name: 'Open account menu' }).click();
    await page.getByRole('radio', { name: 'Dark' }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
  });
});

test.describe('Auth gate', () => {
  test('sends a signed-out visitor to sign in, preserving the target', async ({ page }) => {
    await seedApp(page);
    await page.goto('/modules');
    await expect(page).toHaveURL(/\/login\?next=/);
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  });

  test('the product root shows the welcome page when signed out', async ({ page }) => {
    await seedApp(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/welcome$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('an unknown route shows a public 404 instead of the login redirect', async ({ page }) => {
    await seedApp(page);
    await page.goto('/this/route/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
  });
});
