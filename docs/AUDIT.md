# Repository Audit — 3-tier-app

Date: 2026-12-20
Auditor: automated senior review (full-stack + security + UX)
Branch audited: `feat/ui-auth-aws` (based on `main` @ `bd4603f`)
Scope: every tracked file read directly.

This document records **what actually exists** and **what is risky**, before any
change in this branch. It supersedes the previous AUDIT.md, which described an
older (pre-Vite) five-portal state that no longer exists.

Severity key: **CRITICAL** > **HIGH** > **MEDIUM** > **LOW** > **INFO**

---

## 0. What the repository actually is

The project brief describes a *Next.js 14 App Router* app. **That is not what is
in the repository.** The verified reality:

| Area | Reality |
|------|---------|
| Frontend | **Vite 5 + React 18 + TypeScript + Tailwind** single SPA ([main.tsx](file:///workspace/app/src/main.tsx), [vite.config.ts](file:///workspace/app/vite.config.ts), [index.html](file:///workspace/app/index.html)) |
| Routing | `react-router-dom` v7 with `Routes`/`Route` in [App.tsx](file:///workspace/app/src/App.tsx) — **no Next.js middleware** |
| Backend | **Express 4** app in `src/app/` ([app.js](file:///workspace/app/src/app/app.js)), deployed as a Vercel serverless function ([api/index.js](file:///workspace/app/api/index.js)) |
| UI kit | shadcn-style Radix primitives in [components/ui](file:///workspace/app/src/components/ui) |
| State | `zustand` (persisted) — [useAppStore.ts](file:///workspace/app/src/store/useAppStore.ts) |
| Data | `@tanstack/react-query` + typed client [lib/api.ts](file:///workspace/app/src/lib/api.ts) |
| Charts / graph | `recharts` + `@xyflow/react` |
| Tests | Vitest (API routes) + Playwright (E2E) |
| Infra | 11 Terraform modules + dev/staging/prod roots |

Existing feature surfaces (all must be preserved): Console dashboard +
React Flow topology + failure simulator, Terraform **module explorer**,
**environment comparison** + cost calculator, **API sandbox** + allowlisted
terminal, **docs** with flashcards.

**Bottom line:** phases 1–2 of the brief are ~70% already implemented; phases
3–4 (auth + Connect-AWS) do not exist at all, and there is no Next.js to migrate.

---

## 1. Security

### 1.1 RESOLVED (previously CRITICAL) — no shell execution

The old `POST /api/exec` (raw `child_process.exec`) is **gone**. The replacement
[terminal.js](file:///workspace/app/src/app/routes/terminal.js) is a strict
read-only allowlist: a fixed map of commands, a prefix match, and **no**
`child_process` import anywhere in the tree. ✔ Verified by reading every
`src/app/**` file.

Likewise the old unauthenticated `POST /api/connect-db` SSRF endpoint is gone;
DB credentials come only from env / Secrets Manager ([db.js](file:///workspace/app/src/app/db.js)).
✔

### 1.2 LOW — reflected input in the terminal response

[terminal.js](file:///workspace/app/src/app/routes/terminal.js#L90) echoes the
unknown command back: `Unknown or disallowed command: '${command}'`. React
escapes text nodes, so this is **not** XSS today, but the string is
attacker-controlled and length-bounded only by zod (200 chars). Acceptable;
noted for completeness.

### 1.3 LOW — examples in terminal output (`ls`) are fixed strings

`ls` returns a hard-coded directory listing. No path traversal surface. ✔

### 1.4 HIGH — no authentication exists, and no protected surface

There is **no** auth of any kind. Every page and every `/api/*` route is public
and unauthenticated. Anything that stores per-user data (AWS connections) would
be world-readable today. This branch adds auth + RLS to close it.

### 1.5 MEDIUM — CORS / rate-limit defaults are dev-oriented

[corsMiddleware](file:///workspace/app/src/app/middleware/security.js#L30-L50)
defaults to `http://localhost:5173,http://localhost:4173`; in production a
misconfigured `CORS_ORIGINS` silently blocks the app. Rate limiting is present
and reasonable. ✔ Partial.

### 1.6 MEDIUM — committed `terraform.tfvars`

`environments/*/terraform.tfvars` are tracked. Current values hold no secrets,
but the pattern invites a future leak. There is **no** secret-scanning gate in
CI. **Remediation:** confirm no secret values; add gitleaks to CI.

### 1.7 INFO — security headers present in two places

[vercel.json](file:///workspace/app/vercel.json#L12-L40) sets HSTS, CSP,
`X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; the Express app also
applies helmet in production ([security.js](file:///workspace/app/src/app/middleware/security.js#L22)). Consistent. ✔

---

## 2. Bugs & correctness

| # | Sev | Finding | Evidence |
|---|-----|---------|----------|
| 2.1 | MED | `README.md` documents `npm ci` + `cp .env.example .env`, but **no `.env.example` exists** in the repo. | [README.md](file:///workspace/app/README.md#L114-L124) |
| 2.2 | MED | `docs/AUDIT.md` was **stale** — described files (`src/app/public/index.html`, `/api/exec`) that no longer exist. | this file (rewritten) |
| 2.3 | LOW | `data "template_file"` vs `templatefile()` — check env roots. | `environments/*/main.tf` |
| 2.4 | LOW | Playwright config declares only **2** device projects (desktop 1440 + Pixel 7). The brief needs 8 widths incl. Galaxy Fold, iPad landscape, 1920. | [playwright.config.ts](file:///workspace/app/playwright.config.ts#L30-L39) |
| 2.5 | INFO | No horizontal-overflow guard test exists. | `e2e/` |

---

## 3. Duplication

1. **Security headers** are declared twice — `vercel.json` and helmet. Divergent
   CSP strings are a maintenance trap. Noted; not a bug.
2. `docs/*.md` are embedded as strings in [data/docs.ts](file:///workspace/app/src/data/docs.ts) **and** exist as
   real files. Two sources of truth (accepted: the app must ship without a
   filesystem).

---

## 4. Missing pieces (vs. the brief)

**Auth (Phase 3) — absent**
- No `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email`.
- No Supabase client, no session/cookie handling, no route protection.
- No RLS schema, no `profiles` / `aws_connections` tables.

**Connect AWS (Phase 4) — absent**
- No `/connect-aws` wizard.
- No `/api/aws/*` routes, no `sts:AssumeRole`, no SDK clients beyond
  `client-secrets-manager`.

**UX / responsive (Phases 1, 2, 5) — partial**
- Design tokens, dark/light no-flash, `100dvh`, `viewport-fit=cover`,
  `prefers-reduced-motion` all **exist** ✔.
- Missing primitives: `Input`, `Textarea`, `Select`, `Drawer`, `Table`,
  `Label`/`Field`, password field, strength meter.
- No `clamp()` fluid type scale; no landing page; no AWS-connect docs page.
- No `env(safe-area-inset-*)` on the top bar; bottom nav has it ✔.

**Delivery (Phase 6)**
- No `.env.example`; no Lighthouse CI gate wired to `lighthouserc.json` in the
  app workflow; README lacks auth/AWS setup.

---

## 5. Plan executed on this branch (`feat/ui-auth-aws`)

1. **Design system:** add `Input/Textarea/Select/Drawer/Table/Field/password`,
   a `clamp()` fluid type scale, safe-area + tap-target utilities.
2. **Responsive:** add 8 Playwright device projects and a
   `scrollWidth > innerWidth` guard across every route; force input font ≥16px.
3. **Auth:** Supabase (email/password + Google + reset + verify) behind a
   `isSupabaseConfigured()` guard with a clearly-labelled demo fallback when env
   vars are absent; SPA `<ProtectedRoute>` guard; RLS SQL for `profiles` and
   `aws_connections`.
4. **Connect AWS:** 4-step wizard + `/api/aws/{connect,test,metrics,resources,cost,disconnect}`
   using SDK v3 `sts:AssumeRole` with a per-user External ID, 30s response
   cache, zod validation, rate limiting, timeouts. Short-lived credentials are
   held server-side only and never returned to the browser.
5. **Polish:** landing page, header connection indicator, AWS docs page.
6. **Delivery:** `.env.example`, CI updates, README, final report.

**Not auto-fixable (needs owner):** live Supabase project, Vercel env vars, and a
real AWS account to exercise `sts:AssumeRole` end-to-end.

---

## 6. Explicit non-goals / accepted risks

- We **do not** migrate to Next.js. Doing so would put the five working feature
  surfaces at risk for no functional gain (see §0).
- Demo metrics remain clearly labelled "Demo data" — never presented as live.
- No AWS access keys are ever accepted; only Role ARN + External ID.
