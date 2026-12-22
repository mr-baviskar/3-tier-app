import { test, expect } from '@playwright/test';
import { seedApp, seedDemoSession, gotoApp } from './helpers';

test.describe('Environments, comparison and cost calculator', () => {
  // The console shell is gated; start each test signed in.
  test.beforeEach(async ({ page }) => {
    await seedApp(page);
    await seedDemoSession(page);
  });

  test('renders the three environments and the comparison table', async ({ page }) => {
    await gotoApp(page, '/environments');

    await expect(page.getByRole('heading', { level: 1, name: 'Multi-Environment Dashboard' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Compare environments' })).toBeVisible();

    // All three environments are offered by the comparison selector.
    const group = page.getByRole('group', { name: 'Environments to compare' });
    await expect(group.getByRole('button', { name: /Development/ })).toBeVisible();
    await expect(group.getByRole('button', { name: /Staging/ })).toBeVisible();
    await expect(group.getByRole('button', { name: /Production/ })).toBeVisible();

    // The table renders one column per selected environment (dev + prod by default).
    const table = page.getByRole('table');
    await expect(table).toBeVisible();
    await expect(table.getByRole('columnheader', { name: /Development/ })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: /Production/ })).toBeVisible();
  });

  test('toggling an environment updates the comparison selection', async ({ page }) => {
    await gotoApp(page, '/environments');

    const group = page.getByRole('group', { name: 'Environments to compare' });
    const staging = group.getByRole('button', { name: /Staging/ });
    await expect(staging).toHaveAttribute('aria-pressed', 'false');
    await staging.click();
    await expect(staging).toHaveAttribute('aria-pressed', 'true');
  });

  test('the cost calculator recomputes the monthly total when inputs change', async ({ page }) => {
    await gotoApp(page, '/environments');

    const total = page.getByTestId('cost-total');
    await expect(total).toBeVisible();
    const before = (await total.textContent()) ?? '';

    // Increase ASG size with the keyboard for a deterministic delta.
    const asg = page.getByRole('slider', { name: 'ASG size (instances)' });
    await asg.focus();
    await asg.press('ArrowRight');
    await asg.press('ArrowRight');

    await expect(total).not.toHaveText(before);

    // Switching instance type also moves the estimate.
    const afterAsg = (await total.textContent()) ?? '';
    await page.getByLabel('Instance type').selectOption('c6i.xlarge');
    await expect(total).not.toHaveText(afterAsg);
  });

  test('Multi-AZ switch toggles and changes the estimate', async ({ page }) => {
    await gotoApp(page, '/environments');

    const total = page.getByTestId('cost-total');
    await expect(total).toBeVisible();
    const before = (await total.textContent()) ?? '';

    const multiAz = page.getByRole('switch', { name: 'RDS Multi-AZ' });
    await multiAz.click();
    await expect(multiAz).toHaveAttribute('aria-checked', 'true');
    await expect(total).not.toHaveText(before);
  });
});
