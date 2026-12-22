# Redesign checklist

Status reflects what could be **verified by reading the source in this repository**. It is a code
review, not a screenshot-by-screenshot sign-off: the device/browser matrix in Section 2 still has to
be run. Where a fix touches a purely visual property (edge-touching, alignment) the status means
"the code now uses the shared shell/token that prevents it", and the running app should still be
eyeballed at the widths listed below.

Legend: **Done** = change present and verified in code · **Partial** = partly addressed · **Not
done** = not found in the code read.

---

## 1. Before / after — screenshot problems

| Screen | Problem | Fix | Status |
|---|---|---|---|
| Login | Inputs and buttons touch the screen edge | `AuthLayout` wraps the card in the shared `<Container width="auth">` (`max-w-[440px]`, gutter `clamp(16px,5vw,24px) + env(safe-area-*)`) — never 0px | Done |
| Login | "Forgot password?" label truncated | Moved out of the input into the `Field` `hint` slot; rendered `shrink-0 whitespace-nowrap` in the label row so it cannot clip | Done |
| Login | Password field pre-filled | `useState({ email: '', password: '' })` — password starts empty | Done |
| Login | "Remember me" checked by default | `const [remember, setRemember] = useState(false)` — unchecked | Done |
| Login | Back / theme buttons touch the edge and are under-sized | Header row uses `<Container width="auth">`; Back is `h-11 w-11` (44px), theme toggle sits at the right inside the same gutter | Done |
| Login | Primary button is AI-blue | `Button` `primary` variant is `bg-brand` / `text-brand-fg` (accent orange `#B8650A` / `#E08A1E`) — no blue in the button palette | Done |
| Login | Google button has a faint border | `SocialButtons` (Google + GitHub) use the `outline` variant (`border border-border`) at full token strength, `h-12 w-full` | Done |
| Signup | Fields and buttons touch the edge | Same `AuthLayout` → `<Container width="auth">` shell as login | Done |
| Signup | Submit CTA pushed below the fold / hidden by the keyboard | CTA is `sticky bottom-0` with `sm:static` — pinned above the browser bar on phones, inline from small-tablet up | Done |
| Signup | No password rules shown | `StrengthMeter` (score, label, per-rule checklist) renders as soon as a password is typed | Done |
| Signup | Terms copy mentioned "demo data" | Terms now read "I agree to the Terms of Service and Privacy Policy." linking `/docs` — no data/demo wording | Done |
| Signup | Terms checkbox too small | `Checkbox` is `h-5 w-5` (20px) inside a `min-h-11` label row | Done |
| Welcome | Header crowded and wrapping | Single-row header inside `<Container width="landing">`; desktop nav is `hidden … lg:flex`, phone gets a labelled menu button — no wrap | Done |
| Welcome | "Signed out" toast covered content | Global `Toaster` moved to `main.tsx`: `position="bottom-right"`, offset `calc(env(safe-area-inset-bottom) + 5rem)` (clears the 64px bottom nav), `visibleToasts={3}`, width `min(420px, calc(100vw - 32px))`. The sign-out toast itself still exists (Settings / account menu) but is repositioned | Done |
| Welcome | Gradient hero headline | Hero `<h1>` uses `text-fluid-display font-semibold text-fg`; `.gradient-text` is not used | Done |
| Welcome | Sparkle badge in hero | Hero badge is `<Badge tone="neutral">AWS three-tier observability</Badge>`; no `Sparkles` icon in the hero | Done |
| Welcome | SVG grid background | No grid/aurora background in the hero section | Done |
| Welcome | Trust list uneven | `TRUST` rendered as a `grid gap-3 sm:grid-cols-3` of icon + label rows — evenly spaced | Done |
| Dashboard | 5-control header clipped at the edges | `Topbar` is a sticky `h-14` row inside `<Container width="full">`; on phones it shows brand mark + search + notifications + account menu only — theme / connection / shortcuts live inside the account menu | Done |
| Dashboard | Wrong page title | `PageHeader` title is dynamic: `Welcome, {firstName}` when a name exists, otherwise `Dashboard` | Done |
| Dashboard | Over-long intro paragraph | `PageHeader` description is one short line: "Operations overview for your connected AWS three-tier architecture." | Done |
| Dashboard | "DEMO DATA" badge | No `DemoBadge` / "DEMO DATA" string anywhere in the UI path (`src/**` outside `src/app` server) | Done |
| Dashboard | "Live stream" badge | No "Live stream" label in any page or component | Done |
| Dashboard | "produced by the in-app simulator" text | Removed from the UI; the Console/Dashboard show real CloudWatch data or an honest empty state | Done |
| Dashboard | Time-range control cramped | Console range control is full-width and horizontally scrollable with an edge fade (`.scroll-fade-x no-scrollbar`), `snap-start` buttons | Done |
| Dashboard | Health pill floating / centred and misaligned | The health island is back in normal flow, wrapped in `flex justify-center sm:justify-start` (centred on phones, left-aligned from `sm`). It is no longer absolutely positioned | Done |
| Dashboard | Chart drawn without axes | Both `MetricChart` (Console) and `MetricsChart` (Dashboard) render `XAxis` + `YAxis` plus a `CartesianGrid` and a screen-reader data table | Done |
| Dashboard | "scenario: rds-failover" text | No `scenario:` text anywhere — the server-side simulator (`src/app/simulator.js`) and its `/api/simulate` / `/api/scenarios` routes were deleted outright | Done |
| Dashboard | 6 cramped bottom-nav items covered content | `MobileNav` is exactly 5 slots (`grid-cols-5`: four destinations + "More"), `h-16`, `max-w-[560px]`, `pb-[env(safe-area-inset-bottom)]`, hidden while the keyboard is open; `AppShell` footer reserves `pb-[calc(4rem+env(safe-area-inset-bottom)+1.5rem)]` on phones so the last block clears the bar | Done |

### Previously-flagged leftovers (now closed)

| Area | What | Status |
|---|---|---|
| PWA manifest | `public/manifest.webmanifest` `theme_color` / `background_color` are now `#121413` (dark surface token) and the description no longer mentions "demo metrics, topology simulation" | Done |
| Nav copy | `src/lib/nav.ts` describes the Console as "Metrics, health & real resources", and a real `/topology` entry ("Architecture diagram & layers") was added to `OPS_ITEMS` | Done |
| Backend demo simulator | `src/app/simulator.js`, `src/app/routes/{metrics,events,terminal}.js` and their tests were **deleted**; unwired from `src/app/routes/index.js`, trimmed from `meta.js`, and `SEED_DEMO` / `EVENT_INTERVAL_MS` removed from `config.js`. `src/lib/api.ts` no longer exposes `simulate` / `scenarios` / `terminal` and `DataSource` narrowed to `'static' \| 'estimate'` | Done |
| Orphaned topology code | New `/topology` page (lazy route in `src/App.tsx`) fetches `api.topology()` and renders `TopologyFlow` + `NodeDetailPanel` with full four-state handling and `?node=` deep links | Done |
| Source viewer data | `src/data/sourceFiles.ts` provides the repository's own serverless entry point, container build and boot script — this is **real repo content**, not mock data, so it stays | By design |

---

## 2. Test checklist

Device widths to exercise (each: no horizontal scroll, nothing touching the edge, tap targets ≥ 44px):

- [ ] 320px (smallest foldable)
- [ ] 360px
- [ ] 375px
- [ ] 390px
- [ ] 412px
- [ ] 430px
- [ ] 600px
- [ ] 768px
- [ ] 1024px
- [ ] 1280px
- [ ] 1536px
- [ ] 1920px+

Environment / interaction matrix:

- [ ] Landscape on a phone (short viewport height)
- [ ] OS font size "Large" and browser text zoom / 200% (nothing clips or overlaps)
- [ ] On-screen keyboard open (auth forms: sticky CTA stays visible; bottom nav hides via the `visualViewport` check)
- [ ] Dark theme
- [ ] Light theme
- [ ] System theme (follows OS, no flash on load)
- [ ] `prefers-reduced-motion: reduce` (animations/transitions suppressed by the global media query)
- [ ] Touch input
- [ ] Mouse / keyboard input (focus rings, ⌘K palette, `g` shortcuts)
- [ ] Chrome (desktop + Android)
- [ ] Safari iOS
- [ ] Firefox
- [ ] Edge

### Four states per page

For each page confirm **Loading skeleton → Empty → Error + Retry → Data**. States that do not exist
by design are noted.

**Console (`/`)**
- [ ] Loading skeleton (connection load)
- [ ] Empty — `<ConnectAwsPrompt>` ("Connect your AWS account to see live metrics")
- [ ] Error + Retry (connection error and metrics error, both with `refetch`)
- [ ] Data (KPI grid, charts, resources table)

**Topology (`/topology`)**
- [ ] Loading skeleton (`RouteFallback` while the lazy chunk + `api.topology()` resolve)
- [ ] Empty — `<EmptyState>` "No architecture to draw yet" with real `Connect AWS` + `Upload Terraform files` actions
- [ ] Error + Retry (`<ErrorState onRetry={() => topologyQuery.refetch()}>`)
- [ ] Data — `TopologyFlow` diagram, layer filter chips (`hiddenKinds`), fullscreen toggle, node click opens the right-drawer/bottom-sheet `NodeDetailPanel`, `?node=<id>` deep link

**Modules (`/modules`)**
- [ ] Loading skeleton (list + detail)
- [ ] Empty (with "Clear filters" action)
- [ ] Error + Retry (list error, and "Module not found")
- [ ] Data (module cards + detail)

**Environments (`/environments`)**
- [ ] Loading skeleton
- [ ] Empty
- [ ] Error + Retry
- [ ] Data (env cards, compare, cost calculator)

**Source (`/source`)**
- [ ] Loading skeleton
- [ ] Empty
- [ ] Error + Retry
- [ ] Data
- Note: this page is **static** — it renders `SOURCE_FILES` in tabs with no loading/error/empty
  handling. Only the static "data" state applies.

**API Sandbox (inside `/source`)**
- [ ] Loading (Send button spinner)
- [ ] Empty (no response yet; "Nothing saved yet")
- [ ] Error (network failure surfaces as a toast)
- [ ] Data (status badge, headers, body, saved-request list)

**Costs (`/costs`)**
- [ ] Loading skeleton
- [ ] Empty ("Connect AWS")
- [ ] Error + Retry
- [ ] Data (stat cards, bar chart, table, CSV/JSON export)

**Logs (`/logs`)**
- [ ] Loading skeleton
- [ ] Empty ("No log stream connected")
- [ ] Error + Retry
- [ ] Data
- Note: **empty-only**. CloudWatch Logs is not wired up in this build; there is no loading, error or
  data state.

**Security (`/security`)**
- [ ] Loading skeleton (`SecuritySkeleton`)
- [ ] Empty
- [ ] Error + Retry
- [ ] Data (counts + honest "no findings to show")

**Deployments (`/deployments`)**
- [ ] Loading skeleton
- [ ] Empty ("No pipeline connected")
- [ ] Error + Retry
- [ ] Data
- Note: **empty-only** — no pipeline is connected, so no loading/error/data states exist.

**Settings (`/settings`)**
- [ ] Loading skeleton
- [ ] Empty
- [ ] Error + Retry
- [ ] Data
- Note: static form (auth-gated); no data-fetch states. Save/delete surface as toasts.

**Connections (`/connect-aws`)**
- [ ] Loading skeleton (setup load)
- [ ] Empty (n/a — always a wizard)
- [ ] Error + Retry (setup error)
- [ ] Data (4-step wizard: Why connect, External ID, Create the role, Paste & test)

---

## Future ideas

- **Connect a GitHub repository** so `Modules` / `Source` parse the user's real Terraform (`.tf`)
  and application code instead of the bundled sample files.
- **CloudWatch Logs viewer** with a virtualised list, filter/pattern search, and a real live tail polled
  from the account (there is no SSE channel — the server demo stream was removed).
- **Security analysis** — surface real security-group ingress rules, public-subnet exposure and IAM
  role/policy findings from the connected account, not a static list.
- **AST-based module parser** to extract inputs, outputs, variables and inter-module dependencies
  from Terraform rather than pattern matching.
- **Shareable environment-diff links** so a comparison between two environments can be sent to a
  teammate with a stable URL.
- **PWA install prompt polish** — add a proper PNG/maskable icon set and an in-app install
  affordance (the manifest colours already match the tokens).
- **i18n and RTL** — externalise strings and support right-to-left layouts, including logical
  spacing in the shared `<Container>` gutter.
