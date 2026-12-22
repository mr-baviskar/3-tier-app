import { expect, type Page } from '@playwright/test';

/**
 * Seed the persisted Zustand store before the app boots so the first-run
 * onboarding tour never covers the UI during a test run.
 *
 * The seed is applied only when no persisted state exists yet, so that a
 * `page.reload()` keeps whatever the app itself wrote (e.g. a theme change)
 * instead of being clobbered on every navigation.
 */
export async function seedApp(page: Page, state: Record<string, unknown> = {}) {
  await page.addInitScript((seed) => {
    try {
      if (localStorage.getItem('t3.app')) return;
      localStorage.setItem('t3.app', JSON.stringify({ state: { tourSeen: true, theme: 'dark', ...seed }, version: 0 }));
    } catch {
      /* ignore storage failures */
    }
  }, state);
}

/**
 * Navigate to an app route and wait until the SPA shell has mounted, so global
 * keyboard shortcuts, menus and menus-triggered state are ready to interact
 * with. Returns the navigation response so callers can assert on the status.
 */
export async function gotoApp(page: Page, path = '/') {
  const response = await page.goto(path);
  await page
    .getByRole('button', { name: 'Open command palette' })
    .first()
    .waitFor({ state: 'visible' });
  return response;
}

/**
 * Seed a signed-in demo session before the app boots. The whole console now
 * sits behind the auth gate, so every spec that exercises a console page must
 * start authenticated. Supabase is not configured under `npm run test:e2e`, so
 * the app runs in demo auth mode and reads this key synchronously; the id is
 * hex to match the backend's `demo.<id>` bearer-token format.
 */
export async function seedDemoSession(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        't3.auth.demo',
        JSON.stringify({
          id: 'demo-abc123',
          email: 'demo@example.com',
          fullName: 'Demo User',
          avatarUrl: null,
          emailVerified: true,
          provider: 'email',
        }),
      );
    } catch {
      /* ignore storage failures */
    }
  });
}

/** Collect page errors and console errors so specs can assert a clean run. */
export function trackConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

/** Assert no unexpected console/page errors were captured (ignoring favicon noise). */
export function expectNoConsoleErrors(errors: string[]) {
  const meaningful = errors.filter((text) => !/favicon|Failed to load resource.*favicon/i.test(text));
  expect(meaningful, `console errors: ${meaningful.join(' | ')}`).toHaveLength(0);
}
