import { test, expect } from '@playwright/test';
import { seedApp, seedDemoSession, gotoApp } from './helpers';

test.describe('Console', () => {
  // The console is behind the auth gate; start each test signed in.
  test.beforeEach(async ({ page }) => {
    await seedApp(page);
    await seedDemoSession(page);
  });

  test('shows an honest empty state until AWS is connected', async ({ page }) => {
    await gotoApp(page, '/');

    await expect(page.getByRole('heading', { level: 1, name: 'Console' })).toBeVisible();
    await expect(page.getByText('Connect your AWS account to see live metrics')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Connect AWS' })).toHaveAttribute('href', '/connect-aws');
    await expect(page.getByRole('link', { name: 'Upload Terraform files' })).toBeVisible();
  });

  test('does not show charts, KPIs or polling controls before a role is connected', async ({ page }) => {
    await gotoApp(page, '/');

    // No fabricated metrics or controls may appear without a real connection.
    await expect(page.getByRole('group', { name: 'Metrics time range' })).toBeHidden();
    await expect(page.getByRole('button', { name: /Pause live updates|Resume live updates/ })).toBeHidden();
    await expect(page.getByText('Not connected')).toBeVisible();
  });

  test('the "About this view" disclosure expands to explain the data source', async ({ page }) => {
    await gotoApp(page, '/');

    await page.getByText('About this view').click();
    await expect(page.getByText(/GetMetricData/)).toBeVisible();
  });
});
