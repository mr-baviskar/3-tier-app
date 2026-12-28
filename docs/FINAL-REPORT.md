# Tierqo - Final Report: Real AWS Data, Real Functionality, Honest Status

Task: **"TIERQO - FULLY FUNCTIONAL AWS 3-TIER CONSOLE WITH REAL DATA"**
Repo: `github.com/mr-baviskar/3-tier-app` · Deployed: `tierqo.vercel.app`
Stack (unchanged): **Vite 5 + React 18 + TS SPA** → **Express 4 API** (Vercel serverless via `api/index.js`).

> **Honesty statement up front.** No real, authorized AWS account was available in this
> sandbox, and no Supabase project / GitHub token was provided. Therefore **every
> AWS-data feature is "Implemented but Live Unverified"** - the code paths, IAM
> requirements, honest failure handling and UI states are implemented and unit-tested,
> but they have **not** been exercised against a live account. Nothing below claims live
> verification that did not happen.

---

## 0. Status legend (used in the matrix)

| Label | Meaning |
|-------|---------|
| **Implemented and Live Verified** | Exercised end-to-end against real source data in this environment (e.g. repo files on disk). |
| **Implemented but Live Unverified** | Fully implemented + unit-tested; requires a real AWS / GitHub / Supabase connection to confirm live. |
| **Partial** | Works, but a sub-part is limited by an external permission/setting. |
| **Blocked** | Cannot proceed without something outside the code (account, token, network). |
| **Not Implemented** | Not built. |

---

## 1. Summary of changes

### 1.1 Backend (Express, server-side only)

| File | Change |
|------|--------|
| [aws.js](file:///workspace/3-tier-app/src/app/aws.js) | Rewrote the AWS integration into a truthful, read-only module: cross-account `sts:AssumeRole` + per-user HMAC External ID + 15-min temp credentials (server-side only); `GetCallerIdentity` identity verification; bounded pagination (`collect`), adaptive retries, 30s response cache; per-service `settle()`/`statusOf()` partial-success handling; real `getResources`, `getMetrics`, `getSecurity`, `getTopology`, `getLogs`, `getCost`. A datum that is not read is `null` - never `0`. |
| [routes/aws.js](file:///workspace/3-tier-app/src/app/routes/aws.js) | Connection lifecycle: `GET/POST /aws/connect`, `POST /aws/test`, `/aws/reconnect`, `/aws/disconnect`, `GET /aws/refresh`, `GET /aws/external-id`, `/aws/permissions`. Live data: `/aws/metrics`, `/aws/resources`, `/aws/security`, `/aws/topology`, `/aws/logs`, `/aws/cost`. `connectionStatusFor()` only flips state for `EXPIRED_SESSION`/`BAD_ARN`/`WRONG_EXTERNAL_ID` - a per-service `MISSING_PERMISSION`/transient error leaves the connection `connected`. |
| [github.js](file:///workspace/3-tier-app/src/app/github.js) | **New.** Read-only GitHub Actions client. Repo slug is server-side config only (no SSRF). Maps `friendlyGithubError` (401/403/404/timeout/network); 12s timeout; optional `GITHUB_TOKEN`. Never fabricates runs. |
| [routes/github.js](file:///workspace/3-tier-app/src/app/routes/github.js) | **New.** `GET /github/status|workflows|runs|runs/:id/jobs`; zod-validated ids; 60s cache; `source:'github'` label; `NOT_CONFIGURED` → 200 empty (honest), other errors → 502 with real reason. |
| [routes/index.js](file:///workspace/3-tier-app/src/app/routes/index.js) | Wired `githubRouter` in. |
| [aws-setup.js](file:///workspace/3-tier-app/src/app/aws-setup.js) | Split the read-only permission set into **`REQUIRED_ACTIONS`** and **`OPTIONAL_ACTIONS`**; documented the unavoidable `Resource:"*"` for Describe/List/Get; generates trust policy (with `sts:ExternalId`), permission policy, CloudFormation template and Terraform snippet. **No `AdministratorAccess`.** |
| [config.js](file:///workspace/3-tier-app/src/app/config.js) | Added validated `GITHUB_REPO`, `GITHUB_TOKEN`, `GITHUB_WORKFLOW_REF` (zod, defaults; token server-only). |
| [routes/meta.js](file:///workspace/3-tier-app/src/app/routes/meta.js) | `/api/info` now lists the real endpoint set. |

### 1.2 Frontend (Vite + React SPA)

| File | Change |
|------|--------|
| [DashboardPage.tsx](file:///workspace/3-tier-app/src/pages/DashboardPage.tsx) | `describeHealth()` derives state from **real** target health: `null` → "health unknown", `0/0` → "No resources", only `healthy === total && total > 0` → "All measured tiers healthy". No more `0/0 = 100% healthy`. |
| [ConsolePage.tsx](file:///workspace/3-tier-app/src/pages/ConsolePage.tsx) | Live CloudWatch chart/table bound to real endpoint; honest No Data vs error; memo fix. |
| [SecurityPage.tsx](file:///workspace/3-tier-app/src/pages/SecurityPage.tsx) | Connected iff `data.source === 'aws'` (same DB row the Dashboard uses); evidence-based findings; Secrets Manager **metadata only**; Security Hub / GuardDuty optional with real reason. |
| [TopologyPage.tsx](file:///workspace/3-tier-app/src/pages/TopologyPage.tsx) | Live AWS vs **"Terraform Architecture Preview"** switch, explicitly labelled so a preview is never mistaken for live. |
| [EnvironmentsPage.tsx](file:///workspace/3-tier-app/src/pages/EnvironmentsPage.tsx) | Values labelled `Source = Terraform`; `Deployment = Unverified / Status unavailable` (never implies a verified deployment). |
| [CostExplorerPage.tsx](file:///workspace/3-tier-app/src/pages/CostExplorerPage.tsx) | Real Cost Explorer; `null`-safe totals ("-"), currency, MTD / previous-month / daily / by-service. |
| [LogsPage.tsx](file:///workspace/3-tier-app/src/pages/LogsPage.tsx) | Real CloudWatch Logs: groups, events, search, time window, pagination, refresh, honest `eventError`. |
| [DeploymentsPage.tsx](file:///workspace/3-tier-app/src/pages/DeploymentsPage.tsx) | **Fully rewritten** on **real** GitHub Actions data: workflow config ("GitHub Configuration") + runs table ("GitHub Run") with expandable jobs/steps; honest empty / rate-limit / error states. No simulated success. |
| [ApiSandbox.tsx](file:///workspace/3-tier-app/src/components/source/ApiSandbox.tsx) | **SSRF fix**: only same-origin + API-base **approved prefixes** (`/api/`, `/health`, `/ready`) may be called; anything else is blocked in-UI and at send time. |
| [AppShell.tsx](file:///workspace/3-tier-app/src/components/layout/AppShell.tsx) | Accurate per-route document titles (fixes stale "sign-in" tab title). |
| [LandingPage.tsx](file:///workspace/3-tier-app/src/pages/LandingPage.tsx) | Set a correct public-route tab title. |
| [useAws.ts](file:///workspace/3-tier-app/src/hooks/useAws.ts) / [useGithub.ts](file:///workspace/3-tier-app/src/hooks/useGithub.ts) | React-Query hooks; **one shared `['aws','connection']` key** so Dashboard / Console / Security / Cost / Environments share one connection state. |
| [lib/aws.ts](file:///workspace/3-tier-app/src/lib/aws.ts) / [lib/github.ts](file:///workspace/3-tier-app/src/lib/github.ts) | Typed clients with timeouts + typed errors. |

### 1.3 Dependencies added

Four AWS SDK v3 clients (server-side only), all already-listed family:

```
@aws-sdk/client-cloudwatch-logs   ^3.1197.0
@aws-sdk/client-guardduty         ^3.1197.0
@aws-sdk/client-s3                ^3.1197.0
@aws-sdk/client-securityhub       ^3.1197.0
```

The GitHub integration uses the **global `fetch`** (Node 20) - **no new dependency**.
No frontend bundle-weight dependency was added.

### 1.4 Migrations

**None added.** The existing [0001_init.sql](file:///workspace/3-tier-app/supabase/migrations/0001_init.sql)
already provides `profiles` and `aws_connections` (`role_arn`, `external_id`, `region`,
`status` enum `connected|invalid|expired|disconnected`, `account_id`, `assumed_role_arn`,
`last_checked_at`) with per-user **RLS**. Everything this task persists fits that schema.

### 1.5 Environment variables

Server (see [.env.example](file:///workspace/3-tier-app/.env.example)):

| Var | Required | Purpose |
|-----|----------|---------|
| `AWS_REGION` | yes | Region the role is assumed in. |
| `APP_AWS_ACCOUNT_ID` | yes for onboarding link | Account that runs `sts:AssumeRole`; shown in trust policy. |
| `AWS_ROLE_ASSUMER_ARN` | optional | App-side role; signing creds come from the standard provider chain (IAM role / OIDC), **never a variable**. |
| `AWS_CFN_TEMPLATE_URL` | optional | Enables one-click CloudFormation quick-create. |
| `RATE_LIMIT_SECRET` | yes in prod | HMAC seed for the per-user External ID. |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | yes | JWT verification + per-user rows / account deletion. |
| `GITHUB_REPO` | optional (default `mr-baviskar/3-tier-app`) | Repo whose workflow runs power Deployments. |
| `GITHUB_TOKEN` | optional | Raises anonymous rate limit; unlocks private repos. Server-only. |
| `GITHUB_WORKFLOW_REF` | optional | Default branch/ref for runs. |
| `CORS_ORIGINS`, `RATE_LIMIT_*`, `AUTH_*` | optional | Hardening knobs (defaults provided). |

**No secret is exposed to the browser; no access keys are ever accepted or stored.**

---

## 2. Feature matrix

| Feature | Status | Data source | Label shown | Testing status |
|---------|--------|-------------|-------------|----------------|
| **Dashboard** | Implemented but Live Unverified | `GET /aws/resources` + `/aws/metrics` (real EC2/ASG/ELB/RDS + CloudWatch) | `Live AWS · <region>` | Unit: aws.test.js (28). Health logic for `null`/`0/0` unit-covered. Live: not run. |
| **CloudWatch / Health** | Implemented but Live Unverified | `cloudwatch:GetMetricData` via `/aws/metrics` | `Live AWS · <region>`, "No Data" when empty | Unit-covered; guest memory/filesystem intentionally absent unless CloudWatch Agent present. |
| **Modules** | **Implemented and Live Verified** | Actual repo Terraform files via `/api/modules` (server reads `terraform/`) | `Terraform Configuration` | Unit: catalog.test.js (10). Repo files present on disk. |
| **Environments** | Implemented but Live Unverified | Repo Terraform vars (`/api/environments`) + connection state | `Terraform Configuration`; `Deployment = Unverified / Status unavailable` | Config verified locally; **deployment verification needs AWS → unverified by design.** |
| **Topology** | Implemented but Live Unverified (live) / verified (preview) | Live: `/aws/topology` (VPC/subnet/route/IGW/NAT/ALB/EC2/ASG/RDS). Preview: repo Terraform | `Live AWS · <region>` vs `Terraform Architecture Preview` | Build + types clean; live not run. |
| **Source Explorer** | **Implemented and Live Verified** | Actual repo source files (backend routes, Dockerfile, Compose, bootstrap, Terraform, workflows) | real file paths | E2E source spec present; `.env` never exposed. |
| **API Sandbox** | **Implemented and Live Verified** | Approved real backend endpoints only | - | SSRF blocked (same-origin + `/api/`,`/health`,`/ready`); real HTTP status/body/time. |
| **Security** | Implemented but Live Unverified | `/aws/security`: SGs+ rules, public exposure, RDS accessibility, S3 PAB, encryption, Secrets Manager metadata (never values), Security Hub, GuardDuty | `Live AWS · <region>` | Unit-covered; live not run. |
| **Cost** | Implemented but Live Unverified | `ce:GetCostAndUsage` via `/aws/cost` | `Live AWS · Cost Explorer` | MTD/prev-month/daily/by-service; live not run. |
| **Deployments** | Implemented but Live Unverified | Real GitHub Actions REST (`/api/github/*`) | `GitHub Configuration` / `GitHub Run` | Unit: github.test.js (7). Live GitHub not queried here. |
| **Logs** | Implemented but Live Unverified | `logs:DescribeLogGroups` / `FilterLogEvents` via `/aws/logs` | `Live AWS · <region>` | Real error surfaced; live not run. |

---

## 3. Known-symptom fixes (root-caused)

| # | Symptom | Root cause | Fix |
|---|---------|-----------|-----|
| 1 | Dashboard "connected" but Security "disconnected" | Security derived connection from its own payload, not the shared state | Single `['aws','connection']` query + `connectionStatusFor()` only flips on trust/credential errors, **not** per-service permission errors ([routes/aws.js](file:///workspace/3-tier-app/src/app/routes/aws.js#L69-L73)) |
| 2 | `0/0` shown as 100% healthy | Health inferred from counts | `describeHealth()`: `null`→unknown, `0/0`→No resources, healthy only when `healthy===total>0` ([DashboardPage.tsx](file:///workspace/3-tier-app/src/pages/DashboardPage.tsx#L63-L120)) |
| 3 | Empty CloudWatch charts, vague errors | Missing datapoints coerced to zero; errors swallowed | `null` datapoints + explicit `metricsError` + "No Data" state |
| 4 | Incomplete Deployments & Logs | Deployments was unwired; Logs lacked groups/search/pagination | Real GitHub module + rewritten page; real Logs page |
| 5 | Tab still shows sign-in title after login | Title not updated per route | `TITLE_BY_PATH` + effect in [AppShell.tsx](file:///workspace/3-tier-app/src/components/layout/AppShell.tsx); landing title fix |
| 6 | Static & live info mixed unlabelled | No source labels | Every screen shows `Live AWS · region` / `Terraform Configuration` / `Terraform Architecture Preview` / `GitHub Configuration` / `GitHub Run` |
| 7 | Environment "deployed" not verified | Config implied deployment | `Deployment = Unverified / Status unavailable` |
| 8 | Nonfunctional buttons | Unwired handlers / unrestricted sandbox | Wired refresh/test/reconnect/disconnect; SSRF-limited Sandbox |
| 9 | Missing metrics shown as zero | `0` used as a missing sentinel | `null` everywhere; UI renders "No Data"/"-"/"Unknown" |

---

## 4. Honest-status contract (the core rule)

- **Sources**: `source: 'aws' | 'github' | 'unconnected'`; `status: 'ok' | 'error' | 'unconnected'` per service.
- **Missing ≠ zero**: unread values are `null`; the API returns `source:'unconnected'` and the UI shows a Connect-AWS empty state - never invented numbers.
- **Partial failure**: one service failing (`settle`→`statusOf`) never blanks the rest, and never flips the whole connection.
- **Health**: "healthy" only from real target-health data; otherwise Unknown / Stopped / Unhealthy / No Data.
- **No mutation**: every AWS call is Describe/Get/List. `terraform apply`, `git push`, EC2 start/stop are **not** run anywhere.

---

## 5. Verification performed (this environment)

| Check | Command | Result |
|-------|---------|--------|
| Types | `npm run typecheck` (`tsc -b`) | **clean** |
| Lint | `npm run lint` | **0 errors**, 4 warnings (2× react-refresh in `Avatar`/`password-input`, 1 unused dep in `ConsolePage`, 1 stale eslint-disable - all pre-existing/benign) |
| Unit/API | `npm test` (vitest) | **67 passed / 6 files** (aws 28, auth 12, catalog 10, github 7, errors 6, health 4) |
| Build | `npm run build` | **✓ built in 8.22s** |

**Not run here (and why):** Terraform `validate`/`plan` (no terraform apply; CLI not exercised), Playwright E2E (needs browsers), Lighthouse (needs CI runner), `vercel build` (needs linked project + token), and **any real AWS / GitHub / Supabase call** (no credentials).

---

## 6. Manual AWS checklist (do this to move to "Live Verified")

1. **Create the read-only role in *your* account.** Copy the **trust policy** from
   `/api/aws/external-id` → `buildSetup` (it names `APP_AWS_ACCOUNT_ID` as principal with a
   `sts:ExternalId` condition). The External ID is per-user (`t3-<32 hex>`).
2. **Attach the permission policy** from the same endpoint (`REQUIRED_ACTIONS`, plus
   `OPTIONAL_ACTIONS` for Security Hub / GuardDuty / S3 / Secrets / Logs). **Do not** attach
   `AdministratorAccess`. `Resource:"*"` is unavoidable for Describe/List/Get and is read-only.
3. **Set server env**: `APP_AWS_ACCOUNT_ID`, `AWS_REGION`; ensure the app's own identity
   (IAM role / OIDC) has `sts:AssumeRole` on the customer role. Never store keys in vars.
4. **Connect** in the console (`/connect-aws`): paste the role ARN + region, run **Test** →
   expect `GetCallerIdentity` account ID + assumed-role ARN + ~15-min session expiry.
5. **Verify identity** on Dashboard header (account ID, role ARN, region, last sync).
6. **Verify resources**: EC2, RDS, ALB, VPC/subnets/IGW/NAT/SG/NACL, S3, ASG - compare to the
   AWS console in the same region.
7. **Verify metrics**: CPU/Network/Disk/StatusCheck (EC2), CPU/conns/mem/storage/latency (RDS),
   requests/response-time/5xx + **real** healthy/unhealthy targets (ALB). Empty → "No Data".
8. **Verify network/topology**: edges match real routes; switch toggles Live vs Terraform preview.
9. **Verify security**: SG rules, public exposure, RDS accessibility, S3 PAB, encryption,
   Secrets **metadata**, Security Hub findings, GuardDuty status - each with its real reason.
10. **Verify cost**: MTD / previous month / daily / by-service (note ≤24h billing delay).
11. **Verify logs**: pick a log group, search, change the time window, page through events.
12. **Disconnect** and **reconnect**; confirm a single failed service keeps the account connected,
    and that `disconnect` clears cached creds + responses.

---

## 7. Remaining bugs / missing permissions / untested integrations / trade-offs

**Untested (live).** No authorized AWS account, Supabase project or GitHub token here → every
AWS/GitHub/Supabase path is code-complete and unit-tested but **not live-verified**. This report
does **not** claim production readiness.

**Permissions that will degrade gracefully (reported honestly, not silently):**
- `securityhub:*` / `guardduty:*` not granted → Security shows "not configured / access denied" for those panes.
- `s3:*` not granted → S3 rows show the real reason; no fabricated bucket list.
- `ce:GetCostAndUsage` not granted → Cost page shows the actual AccessDenied reason.
- `logs:*` not granted → Logs shows "Application logging is not configured or access denied".

**Known trade-offs (deliberate, documented in code):**
- Subnet "public" is approximated by `MapPublicIpOnLaunch` (flagged in `aws.js`) - a route-table
  IGW check would be tighter.
- Guest-OS metrics (memory, filesystem) require the **CloudWatch Agent**; without it they are
  "No Data", never zero.
- Cost Explorer is a global (us-east-1) endpoint with ~24h data delay.
- GitHub runs use an **unauthenticated** 60 req/hr budget unless `GITHUB_TOKEN` is set (the UI warns).
- Pagination is bounded (e.g. EC2 max 40 for metrics, 500 for inventory) with a `truncated` flag;
  very large accounts are capped, not silently truncated.
- `AWS_ROLE_ASSUMER_ARN` is informational; real signing credentials come from the provider chain.

**Environment gaps (not code):** Playwright browsers, a Terraform CLI run, a linked Vercel
project and a Lighthouse runner are absent in this sandbox, so those gates were not executed here.

---

## 8. What was intentionally *not* done

- No `terraform apply`, no `git commit`/`push`, no EC2 start/stop, no AWS mutation of any kind.
- No new database migration (existing RLS schema was sufficient).
- No design/branding/architecture rebuild - existing pages, theme (light/dark), routing and
  working features were preserved and extended.
- No demo/simulator mode left in production paths; test mocks stay isolated under `src/app/test/`.

**Bottom line:** the console now reads real data from real AWS/GitHub APIs, every screen labels
its source, missing data is shown as missing (never zero/healthy/success), and destructive actions
are absent or confirmation-gated. All local gates are green. **Live verification against your
authorized AWS account is the one step that remains - and only you can perform it.**
