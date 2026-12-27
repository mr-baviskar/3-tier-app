import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Boxes,
  Check,
  Code2,
  Coins,
  Home,
  Keyboard,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  Network,
  PlugZap,
  Rocket,
  RotateCcw,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Container } from '@/components/common/Container';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionItem } from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

const CHECKLIST_KEY = 't3.manual.checklist';

interface ChecklistStep {
  id: string;
  label: string;
  description: string;
  to: string;
}

/** First-run path through the product. Each step links to the real surface. */
const CHECKLIST: ChecklistStep[] = [
  { id: 'account', label: 'Create your account', description: 'Create an account with your email address.', to: '/signup' },
  { id: 'signin', label: 'Sign in to the console', description: 'Authenticate to reach the operations surface.', to: '/login' },
  { id: 'connect', label: 'Connect a read-only AWS account', description: 'Link an account using a cross-account IAM role.', to: '/connect-aws' },
  { id: 'console', label: 'Open the Console overview', description: 'Read live metrics, health and real resources.', to: '/' },
  { id: 'topology', label: 'Review the Topology', description: 'See how the three tiers connect end to end.', to: '/topology' },
  { id: 'settings', label: 'Set your preferences', description: 'Appearance, session timeout and more.', to: '/settings' },
];

interface GuideStep {
  /** One concrete action the user performs. */
  text: string;
  /** Optional deep link to the surface where the action happens. */
  to?: string;
  toLabel?: string;
}

interface Guide {
  id: string;
  /** Short label for the console area this guide belongs to. */
  area: string;
  /** The page the whole guide is about. */
  to: string;
  icon: LucideIcon;
  /** Task-oriented title — “how to …”. */
  title: string;
  /** One line describing the outcome. */
  summary: string;
  steps: GuideStep[];
}

/**
 * Detailed, task-by-task walkthroughs. Every step mirrors a real control in the
 * console (labels are quoted verbatim) so a new operator can follow along
 * without guesswork — this is the difference between an overview and a manual.
 */
const GUIDES: Guide[] = [
  {
    id: 'connect',
    area: 'Connections',
    to: '/connect-aws',
    icon: PlugZap,
    title: 'Connect your AWS account',
    summary: 'Give the console a read-only view of your account with a cross-account IAM role.',
    steps: [
      { text: 'Open Connections from the sidebar (or the Dashboard callout) to start the wizard.' },
      { text: 'Step 1 — “Why connect”: read what the role can read, then press Next.' },
      { text: 'Step 2 — “External ID”: click Copy External ID and keep it handy; it goes into the role trust policy.' },
      { text: 'Step 3 — “Create the role”: pick CloudFormation (click Open AWS quick-create), Terraform, or the raw Trust policy tab, and create the role in your AWS account.' },
      { text: 'Step 4 — “Paste & test”: paste the Role ARN, choose a Region, and click Test connection. A green “Role is reachable” confirms sts:AssumeRole works.' },
      { text: 'Click Save connection — you land on the Dashboard with the account wired in.' },
    ],
  },
  {
    id: 'console',
    area: 'Console',
    to: '/',
    icon: LayoutDashboard,
    title: 'Read the Console overview',
    summary: 'Watch live CloudWatch metrics and the real resources in the connected account.',
    steps: [
      { text: 'Open Console (the first sidebar item).' },
      { text: 'Use the time-range buttons — 5m, 15m, 30m, 1h, 6h, 24h — to change the CloudWatch look-back window (default 1h).' },
      { text: 'Scan the KPI cards: CPU average, Running instances, Healthy targets, EC2 instances, Load balancers, RDS databases.' },
      { text: 'Expand a tier under “Architecture health” — Presentation, Application or Data — to read what it covers.' },
      { text: 'Read the “CPU utilisation” and “Network throughput” charts, then the “Resources in <region>” table (Type, Name, State, Detail).' },
      { text: 'Use the Pause live updates button to stop the 60-second refresh, or Refresh to fetch right now. If nothing is connected, choose Connect AWS or Upload Terraform files instead.' },
    ],
  },
  {
    id: 'topology',
    area: 'Topology',
    to: '/topology',
    icon: Network,
    title: 'Explore the architecture Topology',
    summary: 'See how the tiers connect — from your live AWS resources or the reference design.',
    steps: [
      { text: 'Open Topology.' },
      { text: 'Switch the source with the “Live AWS” / “Terraform Architecture Preview” buttons.' },
      { text: 'Toggle layers with the filter chips: External, Network, Edge, Security, Storage, Compute, Database, Observability.' },
      { text: 'Drag nodes to rearrange and scroll or pinch to zoom; use the minimap to move around.' },
      { text: 'Click a node to open its detail panel — the selection is saved in the URL (?node=…) so you can share it.' },
      { text: 'Click View fullscreen to study the diagram edge-to-edge, then Exit fullscreen.' },
    ],
  },
  {
    id: 'modules',
    area: 'Modules',
    to: '/modules',
    icon: Boxes,
    title: 'Browse Terraform modules',
    summary: 'Inspect the production modules that build the stack — inputs, outputs and code.',
    steps: [
      { text: 'Open Modules to see the production Terraform modules.' },
      { text: 'Type in “Search modules by name, title or description…” to filter as you type.' },
      { text: 'Click a category chip (All plus the available categories) to narrow the list.' },
      { text: 'Click a module card to open its detail on the right — inputs, outputs, dependencies and the Terraform code.' },
      { text: 'If the grid is empty, click Clear filters to reset. The selected module is deep-linked (?module=…).' },
    ],
  },
  {
    id: 'environments',
    area: 'Environments',
    to: '/environments',
    icon: Layers,
    title: 'Compare environments & estimate cost',
    summary: 'Diff dev, staging and prod, then price a change before you make it.',
    steps: [
      { text: 'Open Environments.' },
      { text: 'Click the dev / staging / prod cards (or their chips) to choose which appear “In compare”; dev and prod are selected by default.' },
      { text: 'Read the “Compare environments” table — rows that differ are highlighted.' },
      { text: 'Switch the tabs below the table to read each environment’s terraform.tfvars.' },
      { text: 'In “Cost calculator”, prefill from an environment, then set Instance type, RDS class and the RDS Multi-AZ switch.' },
      { text: 'Drag the sliders for ASG size, NAT gateways, RDS storage and Monthly traffic — the estimate and optimisation tips update live.' },
    ],
  },
  {
    id: 'source',
    area: 'Source',
    to: '/source',
    icon: Code2,
    title: 'Read the source & call the API sandbox',
    summary: 'Inspect key files and send real requests to the app’s own endpoints.',
    steps: [
      { text: 'Open Source & API Sandbox.' },
      { text: 'Use the file tabs — api/index.js, Dockerfile, user_data.sh.tpl, package.json — to read the source.' },
      { text: 'In “API sandbox”, pick the method (GET, POST, PUT, DELETE) and enter a path such as /api/info.' },
      { text: 'Add headers with Add header, and for non-GET methods type a JSON body.' },
      { text: 'Click Send (or press Ctrl/⌘ + Enter); the response shows status, timing, headers and body.' },
      { text: 'Use Save request to keep it, click a saved request to reload it, or Copy as cURL to reuse it. Only /api/*, /health and /ready on this origin are allowed.' },
    ],
  },
  {
    id: 'costs',
    area: 'Cost Explorer',
    to: '/costs',
    icon: Coins,
    title: 'Read your AWS costs',
    summary: 'Actual spend by service, straight from Cost Explorer.',
    steps: [
      { text: 'Open Cost Explorer.' },
      { text: 'Read the summary cards: Spend (period), Top service, Services tracked, Average per service.' },
      { text: 'Study the “Cost by service” bar chart, then the “All services” table (largest first).' },
      { text: 'Download the data with the CSV or JSON buttons.' },
    ],
  },
  {
    id: 'security',
    area: 'Security',
    to: '/security',
    icon: ShieldCheck,
    title: 'Review your security posture',
    summary: 'Findings, network exposure, encryption and threat-detection status.',
    steps: [
      { text: 'Open Security.' },
      { text: 'Start with the summary cards: Findings (high/medium/low), Security groups, Secrets.' },
      { text: 'Read the “Findings” card — each finding lists its resource and severity.' },
      { text: 'Check “Network exposure” for security groups and any rules marked public.' },
      { text: 'Scan “RDS posture” and “S3 public access block”, then “Secrets Manager” and “Threat detection”.' },
      { text: 'Finish with “Service read status” to see which services were readable (ok / Access denied / error / not connected).' },
    ],
  },
  {
    id: 'logs',
    area: 'Logs',
    to: '/logs',
    icon: ScrollText,
    title: 'Read your logs',
    summary: 'Search CloudWatch log groups and recent events.',
    steps: [
      { text: 'Open Logs.' },
      { text: 'Pick a log group from the dropdown.' },
      { text: 'Type a filter pattern such as ERROR and press Enter or click Search.' },
      { text: 'Change the window with the 15m / 1h / 6h / 24h / 7d buttons.' },
      { text: 'Read the events table (Time, Stream, Message).' },
    ],
  },
  {
    id: 'deployments',
    area: 'Deployments',
    to: '/deployments',
    icon: Rocket,
    title: 'Track your deployments',
    summary: 'Follow GitHub Actions runs and inspect each job.',
    steps: [
      { text: 'Open Deployments.' },
      { text: 'Review “Workflow configuration” for each workflow’s name, path and state.' },
      { text: 'In “Workflow runs”, read the Workflow, Branch, Event, Status, Actor, Started and Duration columns.' },
      { text: 'Click a run row to expand “Run detail” — its jobs and steps with times — and click again to collapse.' },
      { text: 'Use View on GitHub to open the run in a new tab.' },
    ],
  },
  {
    id: 'docs',
    area: 'Docs',
    to: '/docs',
    icon: BookOpen,
    title: 'Find answers in Docs',
    summary: 'Guides and a self-test deck, all in-app.',
    steps: [
      { text: 'Open Docs & Knowledge Base.' },
      { text: 'Use “Search guides…” to filter the list, or click a guide to read it.' },
      { text: 'Use “On this page” to jump to a heading in the current guide.' },
      { text: 'Scroll to “Interview self-test” and click a card to reveal the answer; use Prev / Next or Shuffle.' },
      { text: 'Flip Self-test on to mark cards Got it or Review — progress is saved on this device.' },
    ],
  },
  {
    id: 'settings',
    area: 'Settings',
    to: '/settings',
    icon: Settings,
    title: 'Manage your account',
    summary: 'Profile, appearance, session and account removal.',
    steps: [
      { text: 'Open Settings.' },
      { text: 'Update Full name and click Save changes — email is read-only and shows its verification status.' },
      { text: 'Pick a theme under “Appearance”: Light, Dark or System.' },
      { text: 'Set “Automatic sign-out” to Never, After 15 minutes, After 30 minutes, After 1 hour or After 2 hours.' },
      { text: 'Use Send password reset, Sign out, or Sign out of all devices — signing out asks you to confirm first.' },
      { text: '“Delete account” (Danger zone) asks for confirmation before removing the account.' },
    ],
  },
];

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: '⌘ / Ctrl + K', label: 'Open the command palette' },
  { keys: '⌘ / Ctrl + B', label: 'Collapse or expand the sidebar' },
  { keys: '?', label: 'Show the keyboard shortcuts panel' },
  { keys: 'g then c', label: 'Go to Console' },
  { keys: 'g then t', label: 'Go to Topology' },
  { keys: 'g then m', label: 'Go to Modules' },
  { keys: 'g then d', label: 'Go to Docs' },
  { keys: 'g then u', label: 'Go to this User Manual' },
];

const FAQ: { id: string; q: string; a: string }[] = [
  {
    id: 'aws',
    q: 'Do I need to give the console access to my AWS account?',
    a: 'Yes — but only through a read-only cross-account IAM role. No credentials are stored; the console assumes the role you create and can only read CloudWatch, Cost Explorer and resource metadata.',
  },
  {
    id: 'data',
    q: 'Is the data shown real or simulated?',
    a: 'Everything is real. Metrics, topology, costs, security findings and logs are read from your connected account and the connected repository. Nothing is fabricated — empty states mean the source genuinely returned nothing.',
  },
  {
    id: 'theme',
    q: 'How do I switch between light and dark?',
    a: 'Use the theme toggle in the top bar, or run “Switch to dark/light theme” from the command palette (⌘ / Ctrl + K). Your choice is remembered on this device.',
  },
  {
    id: 'find',
    q: 'How do I find a page quickly?',
    a: 'Open the command palette with ⌘ / Ctrl + K and type any page, module or document — or use the “g then …” shortcuts listed in the Keyboard tab.',
  },
  {
    id: 'timeout',
    q: 'Why was I signed out automatically?',
    a: 'For safety, the console signs you out after a period of inactivity. You can adjust the idle timeout under Settings → Automatic sign-out.',
  },
];

/** Persisted checklist state — survives reloads, no store changes needed. */
function useChecklist() {
  const [done, setDone] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(window.localStorage.getItem(CHECKLIST_KEY) ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(done));
    } catch {
      /* storage may be unavailable (private mode) — progress simply won't persist */
    }
  }, [done]);

  return {
    done,
    toggle: (id: string) => setDone((prev) => ({ ...prev, [id]: !prev[id] })),
    reset: () => setDone({}),
  };
}

/**
 * The User Manual.
 *
 * Rendered two ways so the same detailed guide is reachable everywhere:
 * - in-shell (signed-in operators): inside the console chrome via the router.
 * - standalone (signed-out visitors): a chrome-less page linked from the welcome
 *   page, so people can read it *before* creating an account.
 */
export default function UserManualPage({ standalone = false }: { standalone?: boolean }) {
  const { done, toggle, reset } = useChecklist();
  const [query, setQuery] = useState('');

  useEffect(() => {
    document.title = 'User Manual · Three-Tier Console';
  }, []);

  const completed = CHECKLIST.filter((step) => done[step.id]).length;
  const percent = Math.round((completed / CHECKLIST.length) * 100);

  const guides = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GUIDES;
    return GUIDES.filter((guide) =>
      `${guide.area} ${guide.title} ${guide.summary} ${guide.steps.map((s) => s.text).join(' ')}`
        .toLowerCase()
        .includes(q),
    );
  }, [query]);

  const body = (
    <div className="space-y-6">
      <PageHeader
        title="User Manual"
        description="Step-by-step instructions for every part of the console — what to do, where to do it, and how."
        badge={<Badge tone="brand">Interactive</Badge>}
        actions={
          standalone ? undefined : (
            <Link
              to="/welcome"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-fg transition duration-fast hover:bg-surface-2 focus-ring"
            >
              <Home className="h-4 w-4" aria-hidden /> Welcome page
            </Link>
          )
        }
      />

      <Tabs defaultValue="start">
        <div className="scroll-x">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="start" className="whitespace-nowrap">
              Getting started
            </TabsTrigger>
            <TabsTrigger value="guides" className="whitespace-nowrap">
              How-to guides
            </TabsTrigger>
            <TabsTrigger value="keys" className="whitespace-nowrap">
              Keyboard
            </TabsTrigger>
            <TabsTrigger value="faq" className="whitespace-nowrap">
              FAQ
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ── Getting started ─────────────────────────────────────────── */}
        <TabsContent value="start" className="space-y-5">
          <Card>
            <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <CardTitle>Setup checklist</CardTitle>
                <CardDescription>
                  {completed} of {CHECKLIST.length} steps complete — your progress is saved on this device.
                </CardDescription>
              </div>
              {completed > 0 && (
                <Button variant="ghost" size="sm" onClick={reset} className="self-start">
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-surface-2"
                role="progressbar"
                aria-valuenow={completed}
                aria-valuemin={0}
                aria-valuemax={CHECKLIST.length}
                aria-label="Setup progress"
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <ul className="space-y-2">
                {CHECKLIST.map((step, index) => {
                  const isDone = !!done[step.id];
                  return (
                    <li
                      key={step.id}
                      className={cn(
                        'flex items-start gap-3 rounded-md border p-3 transition duration-base',
                        isDone ? 'border-success/30 bg-success/5' : 'border-border bg-surface',
                      )}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-label={`Mark “${step.label}” as ${isDone ? 'not done' : 'done'}`}
                        onClick={() => toggle(step.id)}
                        className={cn(
                          'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition duration-fast focus-ring',
                          isDone
                            ? 'border-success bg-success text-white'
                            : 'border-border text-transparent hover:border-brand',
                        )}
                      >
                        <Check className="h-3 w-3" aria-hidden />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className={cn('text-sm font-medium', isDone ? 'text-muted line-through' : 'text-fg')}>
                          <span className="mr-1.5 text-muted">{index + 1}.</span>
                          {step.label}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">{step.description}</p>
                      </div>

                      <Link
                        to={step.to}
                        className="mt-0.5 inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium text-muted transition duration-fast hover:border-brand/40 hover:text-fg focus-ring"
                      >
                        Open <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="flex flex-col items-start gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-fg">New here? Work through the how-to guides.</p>
                  <p className="text-xs text-muted">Each guide lists the exact buttons and steps for one part of the console.</p>
                </div>
              </div>
              <Link
                to="/connect-aws"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg shadow-card transition duration-fast hover:brightness-110 focus-ring"
              >
                Connect AWS <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── How-to guides ───────────────────────────────────────────── */}
        <TabsContent value="guides" className="space-y-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search the guides…"
              aria-label="Search the how-to guides"
              className="h-11 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-muted focus-ring"
            />
          </div>

          {guides.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No guides match"
              description="Try a different search term."
              action={{ label: 'Clear search', onClick: () => setQuery('') }}
            />
          ) : (
            <Accordion allowMultiple>
              {guides.map((guide) => (
                <AccordionItem
                  key={guide.id}
                  id={guide.id}
                  title={
                    <span className="flex items-center gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand/10 text-brand" aria-hidden>
                        <guide.icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-fg">{guide.title}</span>
                        <span className="block text-xs font-normal text-muted">{guide.summary}</span>
                      </span>
                    </span>
                  }
                >
                  <div className="pt-1">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
                      Where: <span className="text-muted">{guide.area}</span>
                    </p>
                    <ol className="space-y-3">
                      {guide.steps.map((step, i) => (
                        <li key={step.text} className="flex gap-3">
                          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-fg">
                            {i + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm text-muted">{step.text}</p>
                            {step.to && (
                              <Link
                                to={step.to}
                                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand transition duration-fast hover:underline focus-ring"
                              >
                                {step.toLabel ?? 'Open'} <ArrowRight className="h-3 w-3" aria-hidden />
                              </Link>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-4 border-t border-border/60 pt-3">
                      <Link
                        to={guide.to}
                        className="inline-flex items-center gap-1 text-sm font-medium text-brand transition duration-fast hover:underline focus-ring"
                      >
                        Open {guide.area} <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </div>
                  </div>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </TabsContent>

        {/* ── Keyboard ────────────────────────────────────────────────── */}
        <TabsContent value="keys">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Keyboard className="h-4 w-4 text-muted" aria-hidden />
                <CardTitle>Keyboard shortcuts</CardTitle>
              </div>
              <CardDescription>Move around the console without touching the mouse.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border/60">
                {SHORTCUTS.map((shortcut) => (
                  <li key={shortcut.keys} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="text-sm text-muted">{shortcut.label}</span>
                    <kbd className="shrink-0 rounded border border-border bg-surface-2 px-2 py-1 font-mono text-xs text-fg">
                      {shortcut.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted">
                Tip: press <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-fg">?</kbd>{' '}
                anywhere to open the full shortcuts panel.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── FAQ ─────────────────────────────────────────────────────── */}
        <TabsContent value="faq">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-muted" aria-hidden />
                <CardTitle>Frequently asked questions</CardTitle>
              </div>
              <CardDescription>Common questions about access, data and navigation.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion allowMultiple={false}>
                {FAQ.map((item) => (
                  <AccordionItem key={item.id} id={item.id} title={item.q}>
                    {item.a}
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          <Card className="mt-5">
            <CardContent className="flex flex-col items-start gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <BookMarked className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-fg">Still have questions?</p>
                  <p className="text-xs text-muted">Browse the deeper docs, or read the source and API sandbox.</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link
                  to="/docs"
                  className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium text-fg transition duration-fast hover:bg-surface-2 focus-ring"
                >
                  Docs
                </Link>
                <Link
                  to="/source"
                  className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-medium text-brand-fg shadow-card transition duration-fast hover:brightness-110 focus-ring"
                >
                  Source
                </Link>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );

  if (!standalone) return body;

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-40 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
        <Container width="landing" className="flex h-14 items-center gap-3">
          <Link to="/welcome" className="flex min-w-0 items-center gap-2.5 focus-ring">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand text-xs font-semibold text-brand-fg">
              3T
            </span>
            <span className="truncate whitespace-nowrap text-sm font-semibold">Three-Tier</span>
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            <Link
              to="/login"
              className="hidden h-9 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-muted transition duration-base hover:bg-surface-2 hover:text-fg focus-ring sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-brand px-3.5 text-sm font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring sm:inline-flex"
            >
              <LogIn className="h-4 w-4" aria-hidden /> Get started
            </Link>
          </div>
        </Container>
      </header>
      <main>
        <Container width="landing" className="py-8 lg:py-12">
          {body}
        </Container>
      </main>
    </div>
  );
}
