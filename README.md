# AWS Three-Tier Web Application

![Terraform](https://img.shields.io/badge/Terraform-1.9-7B42BC?logo=terraform&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-Cloud-FF9900?logo=amazonaws&logoColor=white)
![Node](https://img.shields.io/badge/Node-20-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-green.svg)

A production-oriented AWS three-tier web application: modular Terraform for the
infrastructure, a hardened Node/Express API, and a single interactive
Vite + React operations console. The web tier runs on Vercel (static SPA +
serverless API); the AWS stack (CloudFront + S3 / ALB + Auto Scaling / RDS
MySQL) is defined as code for dev, staging, and production.

> **Honesty note:** the console shows **real data read from your own AWS account**
> through a **read-only IAM role** you connect (cross-account `sts:AssumeRole`
> with a unique External ID; credentials stay server-side). When no role is
> connected the API returns `source: 'unconnected'` with empty/zeroed payloads,
> and every screen renders an **honest empty state** with a **Connect AWS**
> action instead of invented numbers. **The console has no in-app simulator and
> never fabricates metrics, topology, costs or logs.**

---

## Architecture

```mermaid
flowchart TD
    User([User]) --> R53[Route 53 - DNS alias]
    R53 --> CF[CloudFront + WAFv2]
    CF -->|static assets| S3[(S3 static bucket<br/>Origin Access Control)]
    CF -->|/api/* + origin-verify header| ALB[Application Load Balancer]
    WAF[WAFv2 - AWS managed rules] -.-> CF
    subgraph VPC
        ALB --> ASG[Auto Scaling Group<br/>EC2 in private app subnets]
        ASG --> RDS[(RDS MySQL - Multi-AZ<br/>private data subnets)]
        ASG --> SM[Secrets Manager<br/>DB credentials]
    end
    ASG --> CW[CloudWatch<br/>metrics, logs, alarms, SNS]
```

### Request flow

1. **Route 53** resolves the domain to the CloudFront distribution.
2. **CloudFront** serves cached static assets from **S3** (via Origin Access
   Control) and forwards `/api/*` to the ALB, injecting a secret
   `X-Origin-Verify` header. **WAFv2** managed rule groups filter traffic at the
   edge.
3. The **ALB** only forwards requests that present the origin-verify header - a
   default action of `403` blocks anything that reaches the ALB directly.
4. **EC2** instances in private app subnets run the Node API, resolve DB
   credentials from **Secrets Manager**, and connect to **RDS MySQL** (Multi-AZ)
   in isolated data subnets.
5. **CloudWatch** collects metrics/logs and drives alarms via SNS.

---

## Interactive console

A single Vite + React 18 + TypeScript + Tailwind SPA (shadcn-style Radix
primitives) replaces the previous hand-written HTML portals. Routes are declared
in [`src/App.tsx`](src/App.tsx) and are lazy-loaded (code-split) behind one
shared Suspense skeleton.

| Route | Access | What you can do |
|-------|--------|-----------------|
| `/welcome` | public | Landing page: hero, capability cards, the four-step AWS connect flow, the security model, an FAQ, and a footer |
| `/login` · `/signup` | public | Email/password auth with inline zod validation, show/hide password, a password strength meter (signup), "remember me", and Google sign-in (Supabase). The signup CTA sticks to the bottom of the viewport on phones |
| `/forgot-password` · `/reset-password` · `/verify-email` | public | Password reset and email-verification flows |
| `/` | protected | **Console** - live CloudWatch EC2 CPU + network metrics for the selected window, an architecture-health accordion derived from the resources the role can read, a KPI grid, and a table of the real EC2 / Auto Scaling / ELB / RDS resources. Empty "Connect AWS" state until a role is linked |
| `/modules` | protected | Terraform module explorer: search, category filter, and a detail pane with inputs, outputs, dependencies and syntax-highlighted HCL (catalogue served by `/api/modules`) |
| `/environments` | protected | Compare the dev / staging / prod stacks side by side plus a live cost calculator (served by `/api/environments`) |
| `/source` | protected | Repository source viewer (serverless entry point, Dockerfile, EC2 bootstrap script) and an **API sandbox** (method/path/headers/body, response viewer, history, "copy as curl"). The sandbox only calls this app's own approved endpoints (`/api/*`, `/health`, `/ready`) - arbitrary hosts are blocked (no open proxy / SSRF) |
| `/costs` | protected | Cost Explorer - **Actual AWS Billing** by service for the period, read live from `ce:GetCostAndUsage` when connected, with CSV/JSON export; honest empty state otherwise. Never conflated with the Estimated Cost Calculator |
| `/security` | protected | Live security posture from authorized AWS APIs: Security Hub & GuardDuty status, security-group ingress/egress with public rules flagged, RDS public/encrypted/Multi-AZ, S3 public-access-block, Secrets Manager **metadata only** (never values). Each service reports its own read status, so one missing permission does not mark the account disconnected |
| `/logs` | protected | CloudWatch Logs: log groups and recent events (`logs:DescribeLogGroups`, `logs:FilterLogEvents`) with group picker, filter pattern, time-range chips (15m–7d) and refresh. Honest "logging not configured" / permission states |
| `/deployments` | protected | GitHub Actions: real workflow **definitions** (labeled *GitHub Configuration*) and real **runs** (labeled *GitHub Run*) with branch, commit, actor, timings, conclusions and per-run jobs/steps. Nothing is simulated; an honest error/empty state is shown when GitHub is unreachable or unconfigured |
| `/docs` · `/docs/aws` | protected | Guides, playbooks and onboarding, plus the full AWS setup guide (permissions, trust policy, revocation) |
| `/dashboard` | protected | Account-scoped overview: connection card, health island, KPI cards, CPU/network chart, a resources table and a cost-by-service list - all from the connected role, or a connect CTA when unconnected |
| `/connect-aws` | protected | 4-step wizard to connect an AWS account via cross-account role + External ID (no access keys) |
| `/settings` | protected | Profile, appearance (theme), security, and account deletion |
| `*` | protected | Custom 404 page |

The console is gated **in full**: every route other than the public
marketing/auth surfaces (`/welcome`, `/login`, `/signup`, `/forgot-password`,
`/reset-password`, `/verify-email`) sits behind a client `ProtectedRoute`, which
redirects a signed-out visitor to `/login?next=<intended-path>` and returns them
to where they meant to go after signing in. The API independently rejects
unauthenticated calls server-side, so the gate is not the only boundary.

Cross-cutting UX: dark/light/system theme (no flash), responsive from **320px**
through 4K with a sidebar → collapsible rail → mobile bottom nav shell, command
palette (`Ctrl/Cmd+K`), keyboard-shortcuts overlay (`?`), skeleton loaders,
toasts, empty/error states, `prefers-reduced-motion` support, WCAG 2.2 AA focus
rings/ARIA, 44px touch targets, safe-area insets, and PWA basics (manifest +
icons). Every wide table/diagram/code block scrolls inside its own container, so
the page never scrolls horizontally at any width.

---

## Project structure

```
3-tier-app/
├── api/index.js                 # Vercel serverless entry (wraps src/app)
├── src/
│   ├── app/                     # Express serverless API (routes, middleware, AWS, tests)
│   ├── components/              # React UI: layout, common, ui, charts, smoothui, …
│   │   └── smoothui/            # Vendored SmoothUI components + lib/animation.ts
│   ├── lib/                     # api client, aws client, auth, nav, env, utils, validation
│   ├── hooks/                   # useAws (React Query), useTheme
│   ├── pages/                   # One component per route (+ pages/auth/*)
│   ├── store/                   # Zustand store (persisted as `t3.app`)
│   └── data/                    # Pure-static content modules (docs, sourceFiles)
├── public/                      # PWA manifest + icons
├── modules/ · environments/ · bootstrap/   # Terraform
├── e2e/                         # Playwright specs
└── supabase/migrations/         # Row-level-security schema
```

- **`api/`** - the single Vercel serverless function. It re-exports the Express
  app from `src/app/app.js`, so the API surface is identical in local dev, in the
  container, and on Vercel.
- **`src/app/`** - the serverless API: route modules (`routes/*.js`), middleware,
  AWS helpers (`aws.js`, `aws-setup.js`), the Supabase admin client, config
  validation, and the Vitest/supertest suite under `test/`.
- **`src/components/`** - all React UI. Sub-folders group by concern
  (`layout/`, `common/`, `ui/`, `charts/`, `auth/`, `docs/`, `environments/`,
  `modules/`, `source/`, `topology/`) and `smoothui/` holds the vendored
  [SmoothUI](https://smoothui.dev) components.
- **`src/lib/`** - framework-agnostic clients and helpers: `api.ts` (catalogue
  API), `aws.ts` (`/api/aws/*` client), `auth.tsx`, `nav.ts`, `env.ts`,
  `utils.ts`, `validation.ts`.
- **`src/hooks/`** - `useAws.ts` (React Query hooks for the AWS endpoints) and
  `useTheme.ts`.
- **`src/pages/`** - one default-exported component per route, plus
  `pages/auth/*`.
- **`src/store/`** - the Zustand store (`useAppStore`), persisted to
  `localStorage` under the key `t3.app`.
- **`src/data/`** - pure-static modules (`docs.ts` for doc content,
  `sourceFiles.ts` for the source viewer). No fabricated operational metrics.
- **`public/`** - the PWA manifest (`manifest.webmanifest`), icons and the
  no-flash theme init script.

---

## Page shell - `<Container>`

[`src/components/common/Container.tsx`](src/components/common/Container.tsx) is
the **one shared page shell**. Every page, header, auth screen, footer, nav and
toast area wraps its content in it so the inline gutter is identical everywhere
and **nothing can touch the screen edge**.

```tsx
<Container width="content">{children}</Container>
```

| Width | Max width | Used for |
|-------|-----------|----------|
| `auth` | `440px` | Auth screens (card + header row) |
| `prose` | `48rem` | Long-form, readable text (FAQ, docs) |
| `landing` | `72rem` | Marketing/landing sections |
| `content` | `100rem` | Console pages inside the app shell |
| `full` | none | Full-bleed rows (the sticky top bar) |

Internals: `margin-inline: auto` (`mx-auto`), `width: 100%`, `min-width: 0`, and
an inline gutter of

```
padding-left/right: calc(clamp(16px, 5vw, 24px) + env(safe-area-inset-left/right, 0px))
```

so the gutter survives notches, rounded corners, foldables and ultrawide
displays and can never collapse to `0px`. **There is exactly one way to lay out
a page - use `<Container>`.** Do not add per-page `px-*`/`max-w-*` wrappers; do
not place any control flush against the viewport edge.

---

## Design tokens

All tokens live in one place - [`src/index.css`](src/index.css) - as
**space-separated RGB triplets** on `[data-theme='light']` / `[data-theme='dark']`.
Because they are triplets (not hex), Tailwind composes them with alpha
(`bg-surface/60`, `bg-brand/10`), and switching `[data-theme]` swaps the whole
palette with zero re-render and no flash of the wrong theme. The theme is
`light | dark | system`.

### Colour

| Role | Token | Light | Dark |
|------|-------|-------|------|
| Background | `--c-bg` | `#F6F5F1` | `#121413` |
| Surface | `--c-surface` | `#FFFFFF` | `#1A1D1B` |
| Surface raised | `--c-surface-2` | `#FBFAF7` | `#222623` |
| Border | `--c-border` | `#DEDBD2` | `#2C312E` |
| Text | `--c-fg` | `#1D211F` | `#E8EAE6` |
| Text muted | `--c-muted` | `#666C66` | `#9AA29C` |
| Accent | `--c-brand` | `#B8650A` | `#E08A1E` |
| Text on accent | `--c-brand-fg` | `#FFFFFF` | `#121413` |
| Success | `--c-success` | `#2F7A4B` | `#4F9D69` |
| Warning | `--c-warning` | `#A87315` | `#D9A441` |
| Danger | `--c-danger` | `#B03F2A` | `#C8553D` |
| Info | `--c-info` | `#3F6F9A` | `#5B8DB8` |

Rules: **one accent** (no second brand hue), 1px borders, radius 6–10px, minimal
shadows, and **no gradients, glow, glassmorphism or gradient text**. Status
colours (`success`/`warning`/`danger`/`info`) are always paired with an icon or
text label - never colour alone.

### Motion

A single easing curve and one duration scale, mirrored in JS at
[`src/components/smoothui/lib/animation.ts`](src/components/smoothui/lib/animation.ts).

| Token | Value | Used for |
|-------|-------|----------|
| `--ease-soft` | `cubic-bezier(0.22, 1, 0.36, 1)` | the only easing curve |
| `--dur-micro` | `300ms` | hover / focus / press |
| `--dur-ui` | `450ms` | dropdowns, tooltips, tabs, accordions |
| `--dur-overlay` | `550ms` | drawers, dialogs, sheets, toasts |
| `--dur-route` | `600ms` | route transitions |
| `--dur-count` | `1000ms` | number counters, chart updates |
| `--stagger` | `80ms` | list / card stagger |

Only `transform` and `opacity` are animated. A global
`@media (prefers-reduced-motion: reduce)` rule neutralises animation/transition
durations, and Motion components additionally short-circuit via
`useReducedMotion()`.

---

## Toast & bottom-nav rules

**Toasts** - configured once in [`src/main.tsx`](src/main.tsx) as a `sonner`
`<Toaster>`:

- `position="bottom-right"`, `duration={5000}`, `visibleToasts={3}`,
  `theme="system"`.
- Width is capped by the `--width` token: `min(420px, calc(100vw - 32px))`.
- Bottom offset is `calc(env(safe-area-inset-bottom) + 5rem)` so the stack
  clears the fixed bottom nav; the mobile offset is the same plus 16px side
  margins.
- The close button sits **inside** the toast on the right via the
  `t3-toast-close` class (styled in `src/index.css`), and the toast surface uses
  the flat `t3-toast` style (1px border, no glow).

**Bottom nav** - [`src/components/layout/MobileNav.tsx`](src/components/layout/MobileNav.tsx):

- **At most 5 slots**: four primary destinations (`BOTTOM_NAV_ITEMS`) plus a
  "More" sheet that opens the remaining nav (Docs, Operations, Account).
- **64px tall** (`h-16`), with `pb-[env(safe-area-inset-bottom)]`, a grid capped
  at `max-w-[560px]`, and 44px+ targets on every item.
- **Hidden while the on-screen keyboard is open** (tracked via
  `window.visualViewport` - hidden when the viewport shrinks by > 140px).
- The active item shows an accent top indicator and `aria-current`, plus a
  screen-reader-only "(current page)" label.

Desktop uses a collapsible sidebar
([`Sidebar.tsx`](src/components/layout/Sidebar.tsx)); the top bar is a sticky
**56px** header ([`Topbar.tsx`](src/components/layout/Topbar.tsx)) rendered
inside `<Container width="full">`, so no control ever touches the screen edge.

---

## Connect your AWS account

The console never asks for AWS access keys. Instead you create a **read-only IAM
role in your own account** that trusts this app's account and requires a unique,
per-user **External ID** (derived server-side as an HMAC of the user id).

1. **Explain** - the wizard explains that access is read-only and revocable.
2. **External ID** - copy the stable, per-user ID the console generates.
3. **Create the role** - deploy the provided CloudFormation template (one-click
   quick-create when a template URL is configured) or apply the equivalent
   Terraform snippet. Both create the same read-only role + trust policy.
4. **Paste & test** - paste the Role ARN, choose the region, and **Test
   connection**. Testing calls `sts:AssumeRole` then `GetCallerIdentity`; saving
   stores the connection. Short-lived credentials live in memory on the server
   and never reach the browser.

### Trust policy

The role trusts only the console's account and only when the request presents
your External ID:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::<console-account-id>:root" },
      "Action": "sts:AssumeRole",
      "Condition": {
        "StringEquals": { "sts:ExternalId": "<your-external-id>" }
      }
    }
  ]
}
```

### Read-only permissions

The role grants **only** read actions, split into **required** (Dashboard,
Resources, CloudWatch, Topology, Cost) and **optional** (Security Hub / GuardDuty
panes, S3 posture, Secrets Manager metadata, CloudWatch Logs) so you can start
with the smallest set and add the rest later. There are no write, create or
delete permissions. The live source of truth is
[`src/app/aws-setup.js`](src/app/aws-setup.js) (also served by
`GET /api/aws/permissions`).

| Group | Actions |
|-------|---------|
| STS (required) | `sts:GetCallerIdentity` |
| CloudWatch (required) | `cloudwatch:GetMetricData`, `ListMetrics` |
| EC2 (required) | `ec2:DescribeInstances`, `DescribeInstanceStatus`, `DescribeTags`, `DescribeRegions`, `DescribeAvailabilityZones`, `DescribeVpcs`, `DescribeSubnets`, `DescribeSecurityGroups`, `DescribeNetworkAcls`, `DescribeInternetGateways`, `DescribeNatGateways` |
| Auto Scaling (required) | `autoscaling:DescribeAutoScalingGroups`, `DescribeAutoScalingInstances` |
| Elastic Load Balancing (required) | `elasticloadbalancing:DescribeLoadBalancers`, `DescribeListeners`, `DescribeTargetGroups`, `DescribeTargetHealth` |
| RDS (required) | `rds:DescribeDBInstances`, `DescribeDBClusters` |
| Cost Explorer (required) | `ce:GetCostAndUsage` |
| CloudWatch (optional) | `cloudwatch:GetMetricStatistics`, `DescribeAlarms` |
| Cost Explorer (optional) | `ce:GetCostForecast`, `GetDimensionValues` |
| S3 (optional) | `s3:ListAllMyBuckets`, `GetBucketLocation`, `GetBucketVersioning`, `GetBucketPublicAccessBlock` |
| CloudWatch Logs (optional) | `logs:DescribeLogGroups`, `logs:FilterLogEvents` |
| Secrets Manager (optional) | `secretsmanager:ListSecrets` (metadata only - values are never read) |
| Security Hub (optional) | `securityhub:DescribeHub`, `GetFindings` |
| GuardDuty (optional) | `guardduty:ListDetectors`, `GetDetector` |

> **No `AdministratorAccess` and no wildcards except `Resource: "*"`.** Every
> action is an inventory Describe/List/Get call that AWS does not allow scoping
> to a specific ARN, so `Resource: "*"` is unavoidable and read-only. The
> generated trust policy uses `sts:AssumeRole` with an `sts:ExternalId`
> condition and the console account as the principals.

### Server environment variables

The server reads these names in
[`src/app/config.js`](src/app/config.js) (validated with zod; a failed parse
aborts startup):

| Variable | Purpose |
|----------|---------|
| `AWS_REGION` | Default region shown in the wizard (default `us-east-1`) |
| `APP_AWS_ACCOUNT_ID` | The console's own account id shown in the trust policy |
| `AWS_ROLE_ASSUMER_ARN` | The role the console signs `sts:AssumeRole` with |
| `AWS_CFN_TEMPLATE_URL` | Optional hosted template URL to enable one-click quick-create |
| `RATE_LIMIT_SECRET` | Secret used to derive the per-user External ID (HMAC) |
| `AUTH_RATE_LIMIT_WINDOW_MS` / `AUTH_RATE_LIMIT_MAX` | Failed auth attempts allowed per IP within the window |
| `AUTH_LOCKOUT_THRESHOLD` / `AUTH_LOCKOUT_MS` | Failures before a per-account pause, and how long it lasts |
| `GITHUB_REPO` | `owner/name` whose GitHub Actions runs power `/deployments` (default `mr-baviskar/3-tier-app`) |
| `GITHUB_TOKEN` | *Server-only* read token for private repos / higher rate limits. Never exposed to the browser |
| `GITHUB_WORKFLOW_REF` | Optional single workflow ref for `/deployments` |

The actual signing credentials come from the **standard AWS provider chain**
(server-side env/instance role) - never from a request. Supabase and database
variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`DB_*`) are also read here. The unlock flow, the exact permissions and how to
revoke access are documented in-app at `/docs/aws`.

---

## Adding to the console

### Adding a SmoothUI component

1. **Vendor it** into `src/components/smoothui/{name}.tsx` (SmoothUI ships
   source, not a runtime dependency) and import it from
   `@/components/smoothui/...`.
2. **Use the shared motion tokens** from
   `@/components/smoothui/lib/animation.ts` (`EASE_SOFT`, `DURATION_MICRO`,
   `DURATION_UI`, `DURATION_OVERLAY`, `DURATION_ROUTE`, `DURATION_COUNT`,
   `STAGGER`, `spring`) - never hard-code a curve or duration.
3. **Animate only `transform` and `opacity`.** No gradients, glow or
   glassmorphism.
4. **Respect `prefers-reduced-motion`** - gate Motion transitions on
   `useReducedMotion()` from `motion/react`, keep `focus-ring`, and expose live
   ARIA values (e.g. `aria-valuenow` for sliders).
5. Confirm `npm run typecheck` and `npm run lint` stay clean and the sticky
   `npm run build` succeeds.

### Adding a page

1. **Create the component** at `src/pages/MyPage.tsx` (default export). Set
   `document.title` in a `useEffect` and render a `<PageHeader … />`.
2. **Wrap content in `<Container>`** - use `width="content"` inside the app
   shell so the gutter is identical to every other page. Nothing may touch the
   screen edge.
3. **Add the lazy route** in [`src/App.tsx`](src/App.tsx):
   `const MyPage = lazy(() => import('@/pages/MyPage'))`, then register it inside
   the protected `<AppShell />` group via `page(<MyPage />)` (the shared
   `Suspense` skeleton). Unknown paths fall through to the 404 catch-all.
4. **Add the nav entry** in [`src/lib/nav.ts`](src/lib/nav.ts) (`NAV_ITEMS`,
   `OPS_ITEMS` or `ACCOUNT_ITEMS`); the sidebar, mobile bottom bar, "More"
   sheet, breadcrumbs and command palette all read from there.
5. **Provide all four states**: a **Loading** skeleton, an **Empty** state, an
   **Error** state with retry, and the **Data** view - and never render
   fabricated data.

---

## Keyboard shortcuts

Press `?` anywhere in the console (or see
[`KeyboardShortcuts.tsx`](src/components/layout/KeyboardShortcuts.tsx)):

| Keys | Action |
|------|--------|
| `⌘ / Ctrl + K` | Open command palette (global search) |
| `⌘ / Ctrl + B` | Toggle the sidebar |
| `?` | Show the shortcuts panel |
| `g` then `c` / `m` / `e` / `s` / `d` / `x` / `l` | Go to Console / Modules / Environments / Source / Docs / Cost Explorer / Logs |
| `⌘ / Ctrl + Enter` | Send the request in the API sandbox |
| `Esc` | Close dialogs & drawers |

---

## Testing

Automated checks run via Vitest (+ supertest for the API) and Playwright:

| Script | What it runs |
|--------|--------------|
| `npm run dev` | Vite dev server (frontend) |
| `npm run build` | `tsc -b && vite build` |
| `npm run preview` | Preview the production build on :4173 |
| `npm run start:api` | Express API locally (default :8080) |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run typecheck` | `tsc -b` (strict) |
| `npm test` | Vitest (API routes + component tests) |
| `npm run test:coverage` | Vitest with coverage |
| `npm run test:e2e` | Playwright (boots the production server automatically) |

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` locally
before pushing.

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 20 LTS (or 22) |
| npm | 10+ |
| Terraform | 1.9+ |
| AWS CLI | v2 |
| Docker (optional) | 24+ |

---

## Local development

```bash
git clone https://github.com/mr-baviskar/3-tier-app.git
cd 3-tier-app
npm ci

cp .env.example .env          # adjust as needed
npm run dev                   # Vite dev server (frontend)
npm run start:api             # Express API on :8080
```

Or run the API + MySQL together:

```bash
docker compose up --build
```

The most common tasks are wrapped in a `Makefile` - run `make` with no arguments
to list them all:

```bash
make install          # npm ci
make dev              # Vite dev server (frontend HMR)
make verify           # full gate: lint + typecheck + tests + build + terraform validate
make test-e2e         # Playwright end-to-end suite
make docker-up        # API + MySQL via docker compose
make tf-validate ENV=prod   # terraform fmt-check + init(no backend) + validate
make tf-plan ENV=staging    # terraform plan for an environment
```

---

## API endpoints

The console talks to the **authenticated `/api/aws/*` routes** for all
account data and to the catalogue routes for the Terraform modules and
environment matrix. Every `/api/aws/*` route requires a valid session and (for
mutations) the anti-CSRF header, and AWS credentials never reach the browser.

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` · `/health` | Liveness probe |
| GET | `/api/ready` | Readiness probe |
| GET | `/api/info` | Build/runtime info and the endpoint list |
| GET | `/metrics` | Prometheus scrape endpoint: HTTP request counters/latency + process gauges (no auth) |
| GET | `/api/modules` · `/api/modules/:name` | Terraform module catalogue (used by `/modules`) |
| GET | `/api/topology` | Reference three-tier architecture graph (used by `/topology`) |
| GET | `/api/environments` | Environment parameter matrix (used by `/environments`) |
| GET | `/api/compare` | Diff two environments |
| GET | `/api/cost-estimate` | Monthly cost estimate from calculator inputs |
| GET | `/api/aws/permissions` | The exact read-only IAM actions the app requests (public) |
| GET | `/api/aws/external-id` | Per-user External ID + onboarding artifacts (auth) |
| GET · POST | `/api/aws/connect` | Read / update the caller's AWS connection (auth, anti-CSRF) |
| POST | `/api/aws/test` | Validate a Role ARN and prove `sts:AssumeRole` works (auth, anti-CSRF) |
| POST | `/api/aws/disconnect` | Remove the stored connection (auth, anti-CSRF) |
| GET | `/api/aws/metrics` · `/api/aws/resources` · `/api/aws/cost` | Live CloudWatch / EC2 / RDS / Cost Explorer reads for a connected account (auth) |
| DELETE | `/api/account` | Delete the caller's account and data (auth, anti-CSRF) |

Inputs are validated with `zod`. There is **no** arbitrary-command execution
endpoint, and **no** simulated-data endpoint: the earlier demo simulator
(`/api/metrics`, `/api/events`, `/api/scenarios`, `/api/simulate`) and the
simulated `/api/terminal` surface have been removed. The catalogue routes serve
the repository's real Terraform module and environment data, and all live
account figures come exclusively from `/api/aws/*` for a connected read-only
role; with no role connected they return `source: "unconnected"` and the UI
shows an honest empty state instead of sample numbers.

The root **`/metrics`** path is a standard Prometheus scrape endpoint backed by
real, dependency-free instrumentation (request counts/latency and process
gauges) - it is unrelated to the removed `/api/metrics` demo simulator.

---

## Terraform

```bash
# One-time: create the remote state bucket + lock table
cd bootstrap && terraform init && terraform apply

cd ../environments/dev
terraform init
terraform plan -var-file="terraform.tfvars" -out=tfplan
terraform apply tfplan        # requires AWS credentials
```

Static checks (no AWS account needed):

```bash
terraform fmt -check -recursive
terraform -chdir=environments/dev init -backend=false && terraform -chdir=environments/dev validate
tflint --recursive
checkov -d . --config-file checkov.yaml
```

### Environment matrix

| Parameter | Dev | Staging | Prod |
|-----------|-----|---------|------|
| AZs | 2 | 2 | 3 |
| NAT gateways | 1 | 2 | 3 (configurable) |
| EC2 instance | t3.micro | t3.small | c6i.large |
| ASG (min/desired/max) | 1/1/3 | 2/2/4 | 3/3/12 |
| RDS class | db.t4g.micro | db.t4g.small | db.r6g.xlarge |
| RDS Multi-AZ | No | Yes | Yes |
| Deletion protection | No | No | Yes |

---

## CI/CD

| Workflow | Triggers | Steps |
|----------|----------|-------|
| `app.yml` | PR + main | `npm ci` → lint → test → build → `docker build` → Trivy scan → container `/api/health` check |
| `terraform.yml` | PR + main | fmt → per-env init/validate → tflint → checkov → OIDC `plan` (PR comment) → `apply` behind a `production` environment approval |
| `web.yml` | PR + main | `npm ci` → lint → typecheck → unit tests → build → Lighthouse CI (4 categories ≥ 0.9) → Playwright E2E incl. responsive device matrix (Chromium + WebKit) → artifact upload |

AWS access uses **GitHub OIDC** - no long-lived keys. Set repository variables
`AWS_ROLE_ARN` and `AWS_REGION` to enable the plan/apply jobs.

---

## Vercel deployment

One Vercel project at the repository root serves both the SPA and the API:

- `vercel.json` rewrites `/api/*` to the serverless function `api/index.js` and
  everything else to the SPA shell (`/index.html`).
- Security headers (HSTS, CSP, `X-Frame-Options`, `Permissions-Policy`, …) are
  set in `vercel.json`; long-cache headers apply to hashed `/assets/*`.

```bash
vercel build           # local build
vercel deploy          # preview
vercel deploy --prod   # production
```

---

## Authentication & accounts

Auth is provided by **Supabase**. Sign in with email & password, **Google** or
**GitHub** OAuth, or a passwordless **magic link** (email one-time link);
password reset and email verification are also supported. Row Level Security is
the real boundary: `supabase/migrations/0001_init.sql` creates `profiles` and
`aws_connections` with RLS policies so **a user can only ever read or write their
own rows** - enforced in the database, not just the UI.

When `SUPABASE_URL`/`SUPABASE_ANON_KEY` are unset the app runs against
**local-only accounts** stored in this browser. This is stated plainly in a
banner (auth mode, not data) - it never fabricates account or AWS data. OAuth and
magic-link sign-in require Supabase and refuse honestly when it is not configured.

**Server-side password proxy.** The browser never posts a password straight to
GoTrue: it calls `/api/auth/*`, where the server applies a per-IP rate limit and
a **per-account lockout** (after `AUTH_LOCKOUT_THRESHOLD` failures an account is
paused for `AUTH_LOCKOUT_MS`), then forwards to Supabase with the server anon key
and returns the session (`src/app/routes/auth.js`, `src/app/authGate.js`). The
client hands that session to the Supabase SDK, so token refresh keeps working -
but every attempt is counted on infrastructure the user cannot bypass. Sign-in
always returns the same generic error whether the address exists or the password
is wrong, so accounts cannot be enumerated. OAuth and email-confirm links stay
client-side; Supabase enforces its own limits on those.

Sign-up and sign-in forms also carry a lightweight **anti-automation guard**
(`src/lib/botGuard.ts`): a hidden honeypot field plus a minimum time-to-submit
check silently drop naive bot/script submissions before they reach the auth
provider. The sign-up form additionally enforces a **password policy** (minimum
length + a breached-password blocklist, mirrored server-side in
`src/app/authGate.js`). These are a first line of defence only - the
authoritative controls (rate limiting, lockout, validation, RLS) live
server-side.

**Session safety.** An idle auto sign-out (configurable in Settings, default 30
minutes) signs a user out of an unattended device, and **Sign out of all
devices** revokes refresh tokens everywhere via Supabase `signOut({ scope:
'global' })`.

Security controls: per-IP rate limiting on auth and write endpoints, a separate
per-account lockout on the password endpoints, an anti-CSRF `X-Requested-With`
header required on state-changing requests, and hardened response headers (CSP,
HSTS, `X-Content-Type-Options`, `frame-ancestors 'none'`) applied by Helmet and
mirrored in `vercel.json`.

---

## Documentation

| Document | Description |
|----------|-------------|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture deep-dive |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | End-to-end deployment guide |
| [SECURITY.md](docs/SECURITY.md) | Security controls and best practices |
| [AUDIT.md](docs/AUDIT.md) | Findings and remediation log |
| [COST_ESTIMATION.md](docs/COST_ESTIMATION.md) | Per-environment cost breakdown |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common failures and fixes |
| [ROLLBACK.md](docs/ROLLBACK.md) | Rollback procedures |
| [INTERVIEW_QUESTIONS.md](docs/INTERVIEW_QUESTIONS.md) | Interview Q&A |
| [ROADMAP.md](docs/ROADMAP.md) | Future improvements |

---

## License

MIT - see the `LICENSE` terms described in the repository.
