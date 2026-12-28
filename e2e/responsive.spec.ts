import { test, expect, type Page } from '@playwright/test';
import { seedApp, seedDemoSession } from './helpers';

/**
 * Public routes (marketing + auth) - rendered without a session.
 */
const PUBLIC_ROUTES = ['/welcome', '/login', '/signup', '/forgot-password', '/reset-password', '/verify-email'];

/**
 * Console routes - the primary console destinations plus the AWS setup guide.
 * These sit behind the auth gate, so they are rendered with a seeded session.
 */
const CONSOLE_ROUTES = ['/', '/topology', '/modules', '/environments', '/source', '/docs', '/docs/aws', '/manual'];

/**
 * Account routes - also gated, and asserted to stay on their own URL.
 */
const ACCOUNT_ROUTES = ['/dashboard', '/connect-aws', '/settings'];

/**
 * The core guard: the document must never be wider than the viewport, i.e. no
 * horizontal page scroll at any width. A single-log pixel of tolerance absorbs
 * sub-pixel rounding.
 */
async function expectNoHorizontalOverflow(page: Page, path: string) {
  const { widest, inner } = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    return {
      widest: Math.max(doc.scrollWidth, body ? body.scrollWidth : 0),
      inner: window.innerWidth,
    };
  });
  expect(widest, `${path}: content is ${widest}px wide but the viewport is only ${inner}px`).toBeLessThanOrEqual(
    inner + 1,
  );
}

async function gotoAndSettle(page: Page, path: string) {
  await page.goto(path);
  // The app shell (and auth layout) always render an h1 once mounted. Waiting on
  // it is a reliable readiness signal without depending on `networkidle`.
  await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(250);
}

test.describe('Responsive: no horizontal overflow', () => {
  for (const path of PUBLIC_ROUTES) {
    test(`${path} fits the viewport`, async ({ page }) => {
      await seedApp(page);
      await gotoAndSettle(page, path);
      await expectNoHorizontalOverflow(page, path);
    });
  }

  test.describe('authenticated routes', () => {
    for (const path of CONSOLE_ROUTES) {
      test(`${path} fits the viewport`, async ({ page }) => {
        await seedApp(page);
        await seedDemoSession(page);
        await gotoAndSettle(page, path);
        await expectNoHorizontalOverflow(page, path);
      });
    }

    for (const path of ACCOUNT_ROUTES) {
      test(`${path} fits the viewport`, async ({ page }) => {
        await seedApp(page);
        await seedDemoSession(page);
        await gotoAndSettle(page, path);
        await expect(page).toHaveURL(new RegExp(`${path.replace('/', '\\/')}$`));
        await expectNoHorizontalOverflow(page, path);
      });
    }
  });
});

test.describe('Responsive: mobile ergonomics', () => {
  // Inputs must stay >= 16px on phones so iOS Safari does not zoom the page.
  test('form inputs are at least 16px on narrow viewports', async ({ page }) => {
    await seedApp(page);
    await page.goto('/login');
    await page.getByRole('heading', { level: 1, name: 'Sign in' }).waitFor();

    const width = page.viewportSize()?.width ?? 0;
    test.skip(width >= 768, 'the 16px floor only applies below the md breakpoint');

    const fontSize = await page
      .getByLabel('Email')
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(16);
  });
});
