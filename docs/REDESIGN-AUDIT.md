# Phase 0 — Audit, mock-data list, root causes & plan

Repo: `mr-baviskar/3-tier-app` (cloned into `/workspace`). Console: Vite + React 18 + TypeScript,
Tailwind v3, Radix primitives, Motion + Framer Motion, Recharts, React Flow, TanStack Query,
Zustand, React Router 7. Express API in `api/` + `src/app/**` deployed as a Vercel serverless
function. **Stack is already React + TS + Tailwind + shadcn-style UI + Motion, so no migration is
required** — the gaps are Tailwind v4 (we stay on v3, which is fine for shadcn/SmoothUI patterns),
the palette, motion tuning and the mock data.

## 1. Pages, components and data sources

Routes (`src/App.tsx`):

| Route | File | Kind |
|---|---|---|
| `/welcome` | `pages/LandingPage.tsx` | public marketing |
| `/login` `/signup` `/forgot-password` `/reset-password` `/verify-email` | `pages/auth/*` | public auth |
| `/` | `pages/ConsolePage.tsx` | console (metrics + topology) |
| `/modules` | `pages/ModulesPage.tsx` | Terraform explorer |
| `/environments` | `pages/EnvironmentsPage.tsx` | comparison + cost calculator |
| `/source` | `pages/SourcePage.tsx` | source viewer + API sandbox + terminal |
| `/costs` `/security` `/logs` `/deployments` | `pages/*Page.tsx` | ops pages |
| `/docs` `/docs/aws` | `pages/DocsPage.tsx` `DocsAwsPage.tsx` | docs |
| `/dashboard` `/connect-aws` `/settings` | account pages | |
| `*` | `NotFoundPage.tsx` | 404 |

Shared components: `components/layout/*` (AppShell, Sidebar, Topbar, MobileNav, AccountMenu,
CommandPalette, NotificationCenter, ConnectionStatus, ThemeToggle, KeyboardShortcuts,
OnboardingTour), `components/common/*` (PageHeader, StatCard, EmptyState/ErrorState, Reveal,
CodeBlock, Avatar, CopyButton), `components/ui/*` (shadcn-style: button, card, input, checkbox,
dialog, drawer, select, slider, switch, tabs, table, tooltip, badge, accordion, field, stepper,
password-input, icon-button, skeleton), `components/smoothui/*` (animated-number, morph-toggle,
status-island, animated-tags, infinite-slider, exposure-slider, ai-prompt-input), `components/charts/*`
(MetricChart, Sparkline), `components/topology/*` (TopologyFlow, NodeDetailPanel).

Data sources:
- **API client** `src/lib/api.ts` → `/api/*` (Express): metrics, topology, modules, environments,
  cost-estimate, scenarios/simulate, terminal.
- **AWS client** `src/lib/aws.ts` → `/api/aws/*` (real, read-only role via STS AssumeRole + External
  ID; credentials stay server-side). This is the *real* path and is wired through `hooks/useAws.ts`.
- **Static/mock** `src/data/ops.ts`, `src/data/sourceFiles.ts`, `src/data/docs.ts`.
- **Server simulator** `src/app/simulator.js` (seeded PRNG) feeding `/api/metrics`, `/api/topology`,
  `/api/simulate`, `/api/scenarios` + the SSE event stream.

> Sections 1–4 record the repo **as found** before implementation. See **§6** for the current status
> of every item flagged for removal.

## 2. Mock / demo / fake / simulated data & wording to remove

| Location | What | Verdict |
|---|---|---|
| `src/app/simulator.js` | whole file — seeded fake CPU/rps/latency/RDS + `SCENARIOS` (kill-instance, rds-failover, az-failure, traffic-spike, set-latency…) | **remove from the UI path** |
| `src/data/ops.ts` | `COST_*` (fake spend), `SECURITY_*` findings/roles/SG rules, `LOG_TEMPLATES`+`makeLogEntry`, `PIPELINE_STAGES`, `DEPLOYMENTS`, `DORA_METRICS`, `OPS_SOURCE_LABEL='Demo data'` | **delete** |
| `src/data/sourceFiles.ts` | pre-baked "source files" presented as the user's source | **delete / gate** |
| `src/components/console/SimulationControls.tsx` | sliders to "kill instance / inject latency / set traffic" + `scenario: rds-failover` | **delete** |
| `ConsolePage.tsx` | `Badge "Live stream"`, `DemoBadge`, `hint="demo data"`, `hint={"scenario: …"}`, the paragraph "produced by the in-app simulator", "Simulate request" button | **remove** |
| `ConsolePage.tsx` metrics wiring | `useEventStream` SSE + `useMetrics` polling the simulator; fabricated series when no account | **replace with real AWS metrics + empty state** |
| `components/common/PageHeader.tsx` + `ui/badge.tsx` | `DemoBadge` ("DEMO DATA") | **remove** |
| `components/auth/DemoModeBanner.tsx` | "Demo auth mode" banner | **reword** to a config notice (auth mode, not data) |
| `components/auth/AuthLayout.tsx` | "Metrics … are clearly labelled demo data unless…" | **remove/reword** |
| `components/auth/SignupPage.tsx` | terms text "…metrics are demo data unless an AWS account is connected" | **reword** |
| `pages/LandingPage.tsx` | "Demo data until you connect", "Demo data — switches to your account…", FAQ "Is the data real or simulated?", fake metric chips (1,284/42%/118ms), fake cost table, "streaming" badge | **remove/reword** |
| `components/layout/AppShell.tsx` footer | "Metrics are clearly labelled demo data unless your AWS account is connected." | **remove/reword** |
| `components/layout/Sidebar.tsx` | subtitle "AWS architecture demo" | **reword** |
| `components/layout/ConnectionStatus.tsx` | amber "Demo data" chip | **reword** to "Not connected" |
| `components/layout/CommandPalette.tsx`, `OnboardingTour.tsx`, `NotificationCenter.tsx`, `Terminal.tsx`, `docs/Flashcards.tsx`, `docs/ArchitectureAssistant.tsx`, `environments/CostCalculator.tsx` | scattered "demo"/simulated copy and fake numbers | **review & reword** |

## 3. Root causes — edge-touching & horizontal overflow

**Viewport meta** is correct (`viewport-fit=cover`, `index.html`). **Global reset** sets
`overflow-x: clip` on `html`/`body` and `box-sizing` via Tailwind preflight — so *page-level*
horizontal scroll is masked, which is why the overflow is invisible to a naive audit and only shows
up as edge-touching content.

Actual root causes found:

1. **Two competing padding systems.** `AppShell` main uses `px-4 md:px-6` with `max-w-[1600px]`;
   `LandingPage`/`AuthLayout` use their own `mx-auto max-w-6xl px-4 sm:px-6`. There is **no single
   `<Container>`**, so gutters differ per page (`16px` vs `24px` vs `40px` on `lg`), and the auth
   header row ([AuthLayout.tsx](file:///workspace/src/components/auth/AuthLayout.tsx#L61-L71)) places
   `Back` + `ThemeToggle` with **no padding and no min 44×44 hit area**, so they read as flush to the
   screen edge. Mobile screenshots show login/signup/dashboard edge-touching; the welcome page looks
   padded only because `max-w-6xl` + `sm:px-6` happens to give it more room at 360px.
2. **`Topbar` packs 5+ controls** ([Topbar.tsx](file:///workspace/src/components/layout/Topbar.tsx#L30-L44)):
   ConnectionStatus + NotificationCenter + ThemeToggle + GitHub + AccountMenu, `h-16`, `px-3`. At
   360px the row overflows/clips at both edges.
3. **`MobileNav` has 6 items** ([MobileNav.tsx](file:///workspace/src/components/layout/MobileNav.tsx#L43-L69)):
   5 `NAV_ITEMS` + More → each flex cell is ~60px and "Environments" (a long word) squeezes/wraps.
4. **No bottom-nav offset**: `AppShell` main uses `pb-24` but the nav is `fixed bottom-0` with
   `env(safe-area-inset-bottom)`; on some pages (`ConsolePage` ends with the topology card +
   `SimulationControls`) the last block sits under the bar.
5. **SVG overflow**: `img,svg,canvas,video { max-width:100% }` is in place, but tall diagrams/charts
   with fixed `h-[480px]` and absolute-positioned floating pills (`StatusIsland` centered via
   `justify-center`) break grid alignment.
6. **Missing `min-width:0`** on some flex/grid children (charts, long titles, table cells) → content
   can push the flex box wider than its track.

Temporary dev-only detector (added for the audit) that flags elements whose right edge exceeds the
viewport or that touch the viewport edge: [src/scripts/overflow-audit.ts](file:///workspace/src/scripts/overflow-audit.ts) — the dev
build exposes `window.__auditOverflow()`, so run it in the browser console on each route at 320–430px
to see the overflowing and edge-touching elements.

## 4. Other findings

- **AI-looking styling:** `--grad-brand` linear-gradient (blue→indigo) used for the logo, brand
  panels, footer mark; `.gradient-text` on the hero H1; `.glass` backdrop-blur on Topbar, MobileNav,
  Landing header; `shadow-glow`; `animate-aurora` blurred blobs; SVG grid background on the hero;
  `Sparkles` icon in the hero badge; chart palette with violet/pink/indigo/cyan rainbow.
- **Palette:** brand is `#2563eb` (blue) — must become accent `#B8650A`/`#E08A1E`.
- **Motion:** durations are fast (120–320ms) and use several easings; SmoothUI motion layer uses
  `ease-out [0.23,1,0.32,1]` and 120–350ms. The brief requires slower/softer timings.
- **Accessibility gaps:** header `ConnectionStatus` chip relies on colour + tooltip (title) but the
  icon-only states are `aria-hidden` with no text alternative on small screens; toast close button
  position; `details/summary` FAQ uses a `+` glyph; several icon-only buttons lack explicit size
  guarantee of 44px (they are 36px).
- **Missing loading/empty/error states:** ops pages render mock arrays directly (no empty/error);
  Console shows fabricated series instead of an empty state when no account is connected.
- **Inconsistent spacing/colors:** mixed `rounded-md`/`rounded-lg`/`rounded-xl`, `surface` vs
  `surface-2/50` vs `/40`, ad-hoc shadows.

## 5. Prioritised plan

**P0 — foundation (blocks everything)**
1. New design tokens: flat palette, level-6–10 radius, minimal shadows, remove `--grad-brand`,
   `.glass`, `.gradient-text`, glow, aurora/flow animations; slow motion tokens.
2. Chart/status palette → token colours + neutrals (max 5 hues).
3. Shared `<Container>` and apply it to every shell, auth screen, header, footer, nav and toasts.

**P1 — the four screens**
4. Login, Signup (auth card, 44px controls, validation, sticky CTA).
5. Welcome/Landing (flat hero, single-row header, trust list, sections, footer).
6. Console (header simplification, empty state, KPIs, scrollable range, health accordion, real data).

**P2 — no demo data**
7. Delete `data/ops.ts`, `SimulationControls`, simulator from the UI path; reword every demo label.
8. Ops pages → honest empty states gated on the real AWS connection.

**P3 — global UX/a11y/perf**
9. Toast system, command palette/breadcrumbs polish, code-split (already lazy), a11y pass, PWA.

Delivered in this pass: P0, P1, P2, plus the P3 toast/a11y items noted in
`docs/REDESIGN-CHECKLIST.md`. Items requiring real credentials/infrastructure (full serverless AWS
route wiring, PWA icon set, deep topology/sandbox features) are listed as follow-ups there.

## 6. Post-implementation status (updated)

Everything in §2 has been resolved. Concretely:

- **Server simulator removed entirely** — `src/app/simulator.js`, `src/app/routes/{metrics,events,terminal}.js`
  and their tests were deleted; unwired from `src/app/routes/index.js`; `SEED_DEMO` / `EVENT_INTERVAL_MS`
  removed from `src/app/config.js`. There is no `/api/metrics`, `/api/events`, `/api/scenarios`,
  `/api/simulate` or `/api/terminal`. `src/lib/api.ts` dropped `simulate` / `scenarios` / `terminal`
  and narrowed `DataSource` to `'static' | 'estimate'`.
- **`src/data/ops.ts` deleted**; the ops pages (`/costs`, `/security`, `/logs`, `/deployments`) render
  honest empty states gated on the real AWS connection.
- **`components/console/SimulationControls.tsx` and `components/layout/Terminal.tsx` deleted.**
- **`docs/ArchitectureAssistant.tsx` and its mock data layer** (`src/data/docs.ts` `ASSISTANT_*` /
  `resolveAssistantReply`) **deleted** — it was a canned-reply + simulated-streaming helper with a
  literal `mock` badge, so it was removed rather than shipped. The SmoothUI `ai-prompt-input.tsx` that
  only powered it was removed with it.
- **`Badge` "DEMO DATA" **DemoBadge** removed**; hero, footer, sidebar, `ConnectionStatus` and the
  auth surfaces reworded; `DemoModeBanner` now describes the **auth** mode (not data).
- **Topology got a real page** (`/topology`) with four-state handling and `?node=` deep links.
- The remaining `mock` / `demo` strings in `src/app/**` are the **auth** fallback (`AuthMode = 'demo'`,
  clearly labelled "Local session") and the in-memory DB notice — they describe auth/DB configuration,
  never fabricated infrastructure figures.
