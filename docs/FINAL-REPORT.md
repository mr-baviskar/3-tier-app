# Final Report — UI/UX + Auth + Connect AWS

Branch: `feat/ui-auth-aws` (5 commits ahead of `main` @ `bd4603f`)
Base: `bd4603f` · Head: `0cc480c` · Diff: **63 files changed, +5867 / −303 (38 new files)**

> Stack note: the brief said "Next.js 14". The repo is actually a **Vite 5 + React 18 + TS SPA**
> with an **Express 4 API** (served as a Vercel serverless function via `api/index.js`).
> Per your decision we **kept Vite + React** and **built real Supabase + AWS code behind
> env-var guards, with a clearly-labelled Demo fallback** when the vars are absent.

---

## 1. What changed

### Phase 1 — Design system + layout
- CSS-variable design tokens (colour, 4/8px spacing, type scale, radius, shadow, motion) in
  `src/index.css` + `tailwind.config.js`.
- Light/dark themes with **no-flash** init (`theme-init.js`) and system-preference support.
- App shell `AppShell.tsx` / `Sidebar.tsx` / `Topbar.tsx`: **desktop sidebar → tablet rail →
  mobile bottom nav**; safe-area insets, `100dvh`, 16px inputs below `md`, ≥44px tap targets.
- Primitives added: `input`, `select`, `checkbox`, `field`, `table` (cards on mobile),
  `drawer`, `password-input`, plus existing `button`, `card`, `dialog`, `tabs`, `skeleton`,
  `tooltip`, `badge`, `slider`, `switch`.
- `CommandPalette` (Ctrl/Cmd+K), `OnboardingTour`, `EmptyState` + `ErrorState`.

### Phase 2 — Responsive (strict)
- Mobile-first; `overflow-x: clip` on the root; wide tables/diagrams/code scroll inside their
  own `scroll-x` container.
- Fluid `clamp()` type; charts/topology pan+zoom on touch; `prefers-reduced-motion` respected.
- Playwright device matrix: **iPhone SE, iPhone 14, Pixel 7, iPad, iPad (landscape),
  Galaxy Fold, Desktop 1280, Desktop 1920**.
- `e2e/responsive.spec.ts` asserts `document.scrollWidth ≤ innerWidth` on **every** route.

### Phase 3 — Auth
- Pages `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`; split
  layout (brand panel + form on desktop, single column on mobile), show/hide password,
  strength meter, inline zod validation, loading states, Google sign-in, remember-me.
- `ProtectedRoute` gates `/dashboard`, `/connect-aws`, `/settings`; account settings + delete
  account.
- Supabase migration `supabase/migrations/0001_init.sql` creates `profiles` and
  `aws_connections` **with Row Level Security** (a user can only touch their own rows).
- Helmet security headers (CSP, HSTS, `X-Content-Type-Options`, `frame-ancestors`). **HSTS and
  CSP `upgrade-insecure-requests` are only emitted over TLS** (fixed a WebKit-only failure).
- No real Supabase project is wired in this sandbox → app runs in **Demo mode** (labelled).

### Phase 4 — Connect your AWS account
- 4-step `/connect-aws` wizard: explain → generate per-user External ID → CloudFormation
  quick-create link + Terraform snippet for a **read-only** role → paste Role ARN (regex) and
  test `sts:AssumeRole`.
- Read-only role: CloudWatch read, EC2/ASG/ELB/RDS describe, Cost Explorer read, trusting the
  app account with an `sts:ExternalId` condition. **No AWS access keys are ever used or stored.**
- Route handlers: `/api/aws/connect`, `/api/aws/test`, `/api/aws/disconnect`,
  `/api/aws/metrics`, `/api/aws/resources`, `/api/aws/cost` — bearer token + `X-Requested-With`
  anti-CSRF header, zod validation, rate limit, timeouts, 30s response cache; short-lived
  credentials stay server-side.
- Dashboard uses live data when connected, otherwise **"Demo data"** with a banner + CTA;
  connection-status indicator in the header; friendly errors for bad ARN / missing permission /
  wrong External ID / expired session; `/docs/aws` setup + revoke guide.

### Phase 5 — Polish
- Landing, dashboard and console pages rebuilt on the new shell; skeletons, empty/error states,
  toasts (sonner), smooth transitions; onboarding tour for first login.

### Phase 6 — Quality + deploy
- ESLint + Prettier + strict TS; Vitest unit tests; Playwright E2E; Lighthouse CI config;
  GitHub Actions (`lint → typecheck → test → build → Lighthouse → E2E`, Chromium **and**
  WebKit); `vercel.json` security headers; `.env.example`; README updated.
- Security: the old shell-executing `/api/exec` is gone — `/api/terminal` is a **strict
  allowlist** with no `child_process`.

---

## 2. Verification performed (all green)

| Check | Command | Result |
|-------|---------|--------|
| Lockfile sync | `npm ci --dry-run` | up to date |
| Lint | `npm run lint` | **0 errors**, 1 pre-existing `react-refresh` warning |
| Types | `npm run typecheck` | clean (`tsc -b`) |
| Unit | `npm test` | **67 passed (7 files)** |
| Build | `npm run build` | ✓ built in 8.90s |
| E2E | `npx playwright test` | **187 passed, 5 skipped, 0 failed** (8 projects) |
| Overflow | `responsive.spec.ts` | 0 horizontal-overflow failures on any route |
| No-shell | grep `child_process` | none (allowlist only) |

The 5 skips are the "≥768px mobile ergonomics" assertions correctly skipping on desktop/iPad.

---

## 3. What I could NOT verify (and why)

1. **`vercel build`** — needs a linked Vercel project + `VERCEL_TOKEN`. The sandbox has neither,
   so it stops at `[BUILD_PROJECT_SETTINGS_REQUIRED]`. What *is* verified: `vercel.json` is valid
   JSON, the serverless entry `api/index.js` exports the Express app, and the exact build
   command (`npm run build`) succeeds and produces `dist/`.
2. **Lighthouse mobile ≥ 0.9** — configured (`lighthouserc.json`, mobile preset, 9 routes, error
   at 0.9) but not executed here: it needs Chrome and a throttled warm runner. A heavily
   CPU-throttled sandbox would fail Performance for environmental reasons, not app quality, so
   it is left to CI where it is meaningful.
3. **Real Supabase flows & real AWS AssumeRole** — require a Supabase project and an AWS account;
   both are absent. The code paths are guarded and fall back to a labelled Demo mode.
4. **Push + PR** — no GitHub credentials (`GIT_TERMINAL_PROMPT=0`, no token). Network egress
   works (anonymous `git ls-remote` succeeds), so this is purely authentication.

---

## 4. Manual steps for you

### A. Push + open the PR
```bash
git push -u origin feat/ui-auth-aws
# then open the PR against main (body below)
```

### B. Supabase (Phase 3)
1. Create a project at supabase.com.
2. Run `supabase/migrations/0001_init.sql` in the SQL editor (creates `profiles` +
   `aws_connections` with RLS).
3. Enable Email + Google providers (add the Google OAuth client id/secret and the redirect URL
   `https://<your-domain>/login`).
4. Set the env vars (below).

### C. Vercel env vars (Project → Settings → Environment Variables)
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY` (server-only), `NEXT_PUBLIC_APP_URL`, `AWS_REGION`,
`APP_AWS_ACCOUNT_ID`, `AWS_ROLE_ASSUMER_ARN`, `AWS_CFN_TEMPLATE_URL` (optional),
`RATE_LIMIT_SECRET`.

### D. AWS account for AssumeRole
1. In the app's AWS account create the role that performs `sts:AssumeRole`
   (`AWS_ROLE_ASSUMER_ARN`) with credentials from the standard provider chain (IAM role / OIDC on
   Vercel) — never from a variable.
2. Set `APP_AWS_ACCOUNT_ID` and, optionally, `AWS_CFN_TEMPLATE_URL` to enable the one-click
   quick-create link.
3. Users create the read-only role in *their* account from `/connect-aws` (the wizard shows the
   CloudFormation link and Terraform snippet with the `sts:ExternalId` condition).

### E. Run Lighthouse in CI
`npx lhci autorun` (uses `lighthouserc.json`) after `npm run build && npm run preview`.

---

## 5. PR body

Title: **feat: design system, auth, secure Connect-AWS and full responsiveness**

```
## Summary
UI/UX overhaul + Supabase auth + secure cross-account "Connect your AWS account",
fully responsive 320px→4K. All existing features kept (metrics, topology simulation,
Terraform module explorer, environment comparison, API sandbox).

## Commits
- chore: tooling, deps, CI gates, Lighthouse thresholds, env example and docs
- feat(ui): design tokens, theming, responsive app shell and UI primitives
- feat(auth): Supabase signup/login, protected routes, RLS and security hardening
- feat(aws): cross-account connect wizard and read-only AWS API
- test(e2e): responsive device matrix and auth/aws coverage

## Security
- No AWS access keys; cross-account IAM role + per-user External ID only
- Supabase RLS (profiles, aws_connections); service-role key server-only
- Helmet headers; HSTS/CSP upgrade only over TLS; /api/terminal is an allowlist
- No secrets/.env/.tfstate committed (.env.example provided)

## Verification
npm ci --dry-run · lint (0 errors) · typecheck · 67 unit tests · build ✓ ·
Playwright 187 passed / 5 skipped / 0 failed across 8 device projects; no horizontal overflow.

## Not verified here (manual)
vercel build (needs token), Lighthouse (needs CI runner), real Supabase/AWS (need accounts).
```
