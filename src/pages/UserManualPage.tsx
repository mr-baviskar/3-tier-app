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
  Gauge,
  Home,
  KeyRound,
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
import { CodeBlock } from '@/components/common/CodeBlock';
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
  { id: 'logs', label: 'Enable the optional permissions', description: 'Add the Logs/Security actions to unlock every pane.', to: '/connect-aws' },
  { id: 'settings', label: 'Set your preferences', description: 'Appearance, session timeout and more.', to: '/settings' },
];

interface GuideStep {
  /** One concrete action the user performs. */
  text: string;
  /** Optional deep link to the surface where the action happens. */
  to?: string;
  toLabel?: string;
}

type GuideGroup = 'Access & account' | 'Console' | 'Operations' | 'Reference';

interface Guide {
  id: string;
  /** Section this guide belongs to. */
  group: GuideGroup;
  /** Short label for the console area this guide belongs to. */
  area: string;
  /** The page the whole guide is about. */
  to: string;
  icon: LucideIcon;
  /** Task-oriented title - “how to …”. */
  title: string;
  /** One line describing the outcome. */
  summary: string;
  steps: GuideStep[];
}

/** Order the guide sections render in. */
const GUIDE_GROUPS: GuideGroup[] = ['Access & account', 'Console', 'Operations', 'Reference'];

/**
 * Detailed, page-by-page walkthroughs. Every step mirrors a real control in the
 * console (labels are quoted verbatim) so a new operator can follow along
 * without guesswork - this is the difference between an overview and a manual.
 */
const GUIDES: Guide[] = [
  // ── Access & account ────────────────────────────────────────────────────
  {
    id: 'welcome',
    group: 'Access & account',
    area: 'Welcome',
    to: '/welcome',
    icon: Home,
    title: 'Start from the Welcome page',
    summary: 'The public landing page - what it explains and where each button goes.',
    steps: [
      { text: 'Open the site; the Welcome (landing) page is the first screen and needs no account.' },
      { text: 'Read the hero and the three-tier overview to understand what the console does.' },
      { text: 'Use the top-bar buttons: Sign in goes to the login page, Get started goes to sign-up.', to: '/manual', toLabel: 'This manual' },
      { text: 'Open User Manual from the header at any time to read these guides before signing up.' },
    ],
  },
  {
    id: 'signup',
    group: 'Access & account',
    area: 'Sign up',
    to: '/signup',
    icon: LogIn,
    title: 'Create your account',
    summary: 'Register with your email so you can sign in to the console.',
    steps: [
      { text: 'Open Sign up from the header (or Get started).' },
      { text: 'Enter your Full name, Email and Password, then submit the form.' },
      { text: 'If email verification is enabled, open the message we send and confirm your address; otherwise you go straight in.' },
      { text: 'Already have an account? Use the “Sign in” link on the form.' },
    ],
  },
  {
    id: 'signin',
    group: 'Access & account',
    area: 'Sign in',
    to: '/login',
    icon: LogIn,
    title: 'Sign in and recover your password',
    summary: 'Authenticate, or reset the password when you have forgotten it.',
    steps: [
      { text: 'Open Sign in and enter your Email and Password, then submit.' },
      { text: 'No password? Use the magic-link form to get a one-time sign-in link by email.' },
      { text: 'Forgot your password? Click “Forgot password”, then open the emailed link to set a new one.', to: '/forgot-password' },
      { text: 'After confirming an email link you land on the Verify email page, which signs you in automatically.', to: '/verify-email' },
    ],
  },
  {
    id: 'connect',
    group: 'Access & account',
    area: 'Connections',
    to: '/connect-aws',
    icon: PlugZap,
    title: 'Connect your AWS account',
    summary: 'Give the console a read-only view of your account with a cross-account IAM role.',
    steps: [
      { text: 'Open Connections from the sidebar (or the Dashboard callout) to start the wizard.' },
      { text: 'Step 1 - “Why connect”: read what the role can read, then press Next.' },
      { text: 'Step 2 - “External ID”: click Copy External ID and keep it handy; it goes into the role trust policy.' },
      { text: 'Step 3 - “Create the role”: pick CloudFormation (click Open AWS quick-create), Terraform, or the raw Trust policy tab, and create the role in your AWS account. See the “AWS setup” tab for the full click-by-click steps.' },
      { text: 'Step 4 - “Paste & test”: paste the Role ARN, choose a Region, and click Test connection. A green “Role is reachable” confirms sts:AssumeRole works.' },
      { text: 'Click Save connection - you land on the Dashboard with the account wired in.' },
    ],
  },
  {
    id: 'dashboard',
    group: 'Access & account',
    area: 'Dashboard',
    to: '/dashboard',
    icon: Gauge,
    title: 'Read the account Dashboard',
    summary: 'A single-screen health and spend overview for the connected account.',
    steps: [
      { text: 'Open Dashboard (Account section of the sidebar).' },
      { text: 'If nothing is connected yet, read the “No AWS account connected” callout and click Connect AWS.' },
      { text: 'Read the Status Island banner for the overall health verdict and the per-tier rows beneath it.' },
      { text: 'Scan the four KPI cards: Avg CPU, Instances, Resources and Cost (month to date).' },
      { text: 'Study the “CPU utilisation” chart (switch CPU / Network) and the “Resources” and “Cost by service” tables.' },
      { text: 'Use Re-test to re-check the connection, Refresh to reload everything, or Disconnect to revoke access.' },
    ],
  },
  {
    id: 'settings',
    group: 'Access & account',
    area: 'Settings',
    to: '/settings',
    icon: Settings,
    title: 'Manage your account',
    summary: 'Profile, appearance, session and account removal.',
    steps: [
      { text: 'Open Settings.' },
      { text: 'Update Full name and click Save changes - email is read-only and shows its verification status.' },
      { text: 'Pick a theme under “Appearance”: Light, Dark or System.' },
      { text: 'Set “Automatic sign-out” to Never, After 15 minutes, After 30 minutes, After 1 hour or After 2 hours.' },
      { text: 'Use Send password reset, Sign out, or Sign out of all devices - signing out asks you to confirm first.' },
      { text: '“Delete account” (Danger zone) asks for confirmation before removing the account.' },
    ],
  },

  // ── Console ─────────────────────────────────────────────────────────────
  {
    id: 'console',
    group: 'Console',
    area: 'Console',
    to: '/',
    icon: LayoutDashboard,
    title: 'Read the Console overview',
    summary: 'Watch live CloudWatch metrics and the real resources in the connected account.',
    steps: [
      { text: 'Open Console (the first sidebar item).' },
      { text: 'Use the time-range buttons - 5m, 15m, 30m, 1h, 6h, 24h - to change the CloudWatch look-back window (default 1h).' },
      { text: 'Scan the KPI cards: CPU average, Running instances, Healthy targets, EC2 instances, Load balancers, RDS databases.' },
      { text: 'Expand a tier under “Architecture health” - Presentation, Application or Data - to read what it covers.' },
      { text: 'Read the “CPU utilisation” and “Network throughput” charts, then the “Resources in <region>” table (Type, Name, State, Detail).' },
      { text: 'Use the Pause live updates button to stop the 60-second refresh, or Refresh to fetch right now. If nothing is connected, choose Connect AWS or Upload Terraform files instead.' },
    ],
  },
  {
    id: 'topology',
    group: 'Console',
    area: 'Topology',
    to: '/topology',
    icon: Network,
    title: 'Explore the architecture Topology',
    summary: 'See how the tiers connect - from your live AWS resources or the reference design.',
    steps: [
      { text: 'Open Topology.' },
      { text: 'Switch the source with the “Live AWS” / “Terraform Architecture Preview” buttons.' },
      { text: 'Toggle layers with the filter chips: External, Network, Edge, Security, Storage, Compute, Database, Observability.' },
      { text: 'Drag nodes to rearrange and scroll or pinch to zoom; use the minimap to move around.' },
      { text: 'Click a node to open its detail panel - the selection is saved in the URL (?node=…) so you can share it.' },
      { text: 'Click View fullscreen to study the diagram edge-to-edge, then Exit fullscreen.' },
    ],
  },
  {
    id: 'modules',
    group: 'Console',
    area: 'Modules',
    to: '/modules',
    icon: Boxes,
    title: 'Browse Terraform modules',
    summary: 'Inspect the production modules that build the stack - inputs, outputs and code.',
    steps: [
      { text: 'Open Modules to see the production Terraform modules.' },
      { text: 'Type in “Search modules by name, title or description…” to filter as you type.' },
      { text: 'Click a category chip (All plus the available categories) to narrow the list.' },
      { text: 'Click a module card to open its detail on the right - inputs, outputs, dependencies and the Terraform code.' },
      { text: 'If the grid is empty, click Clear filters to reset. The selected module is deep-linked (?module=…).' },
    ],
  },
  {
    id: 'environments',
    group: 'Console',
    area: 'Environments',
    to: '/environments',
    icon: Layers,
    title: 'Compare environments & estimate cost',
    summary: 'Diff dev, staging and prod, then price a change before you make it.',
    steps: [
      { text: 'Open Environments.' },
      { text: 'Click the dev / staging / prod cards (or their chips) to choose which appear “In compare”; dev and prod are selected by default.' },
      { text: 'Read the “Compare environments” table - rows that differ are highlighted.' },
      { text: 'Switch the tabs below the table to read each environment’s terraform.tfvars.' },
      { text: 'In “Cost calculator”, prefill from an environment, then set Instance type, RDS class and the RDS Multi-AZ switch.' },
      { text: 'Drag the sliders for ASG size, NAT gateways, RDS storage and Monthly traffic - the estimate and optimisation tips update live.' },
    ],
  },
  {
    id: 'source',
    group: 'Console',
    area: 'Source',
    to: '/source',
    icon: Code2,
    title: 'Read the source & call the API sandbox',
    summary: 'Inspect key files and send real requests to the app’s own endpoints.',
    steps: [
      { text: 'Open Source & API Sandbox.' },
      { text: 'Use the file tabs - api/index.js, Dockerfile, user_data.sh.tpl, package.json - to read the source.' },
      { text: 'In “API sandbox”, pick the method (GET, POST, PUT, DELETE) and enter a path such as /api/info.' },
      { text: 'Add headers with Add header, and for non-GET methods type a JSON body.' },
      { text: 'Click Send (or press Ctrl/⌘ + Enter); the response shows status, timing, headers and body.' },
      { text: 'Use Save request to keep it, click a saved request to reload it, or Copy as cURL to reuse it. Only /api/*, /health and /ready on this origin are allowed.' },
    ],
  },

  // ── Operations ──────────────────────────────────────────────────────────
  {
    id: 'costs',
    group: 'Operations',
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
      { text: 'If the page is empty, make sure Cost Explorer is enabled in your AWS account and ce:GetCostAndUsage is granted (see the “AWS setup” tab).' },
    ],
  },
  {
    id: 'security',
    group: 'Operations',
    area: 'Security',
    to: '/security',
    icon: ShieldCheck,
    title: 'Review your security posture',
    summary: 'Findings, network exposure, encryption and threat-detection status.',
    steps: [
      { text: 'Open Security.' },
      { text: 'Start with the summary cards: Findings (high/medium/low), Security groups, Secrets.' },
      { text: 'Read the “Findings” card - each finding lists its resource and severity.' },
      { text: 'Check “Network exposure” for security groups and any rules marked public.' },
      { text: 'Scan “RDS posture” and “S3 public access block”, then “Secrets Manager” and “Threat detection”.' },
      { text: 'Finish with “Service read status” to see which services were readable (ok / Access denied / error / not connected). “Access denied” rows need the optional permissions - see the “AWS setup” tab.' },
    ],
  },
  {
    id: 'logs',
    group: 'Operations',
    area: 'Logs',
    to: '/logs',
    icon: ScrollText,
    title: 'Read your logs',
    summary: 'Search CloudWatch log groups and recent events.',
    steps: [
      { text: 'Open Logs.' },
      { text: 'Pick a log group from the dropdown (the first one is selected automatically).' },
      { text: 'Type a filter pattern such as ERROR and press Enter or click Search.' },
      { text: 'Change the window with the 15m / 1h / 6h / 24h / 7d buttons.' },
      { text: 'Read the events table (Time, Stream, Message).' },
      { text: 'If you see “Could not load logs”, the connected role is missing the two logs: actions - add them in AWS (see the “AWS setup” tab, “Enable CloudWatch Logs”).' },
    ],
  },
  {
    id: 'deployments',
    group: 'Operations',
    area: 'Deployments',
    to: '/deployments',
    icon: Rocket,
    title: 'Track your deployments',
    summary: 'Follow GitHub Actions runs and inspect each job.',
    steps: [
      { text: 'Open Deployments.' },
      { text: 'Review “Workflow configuration” for each workflow’s name, path and state.' },
      { text: 'In “Workflow runs”, read the Workflow, Branch, Event, Status, Actor, Started and Duration columns.' },
      { text: 'Click a run row to expand “Run detail” - its jobs and steps with times - and click again to collapse.' },
      { text: 'Use View on GitHub to open the run in a new tab. This page is read-only - it reports pipeline status, it does not trigger or roll back a deploy.' },
    ],
  },

  // ── Reference ───────────────────────────────────────────────────────────
  {
    id: 'docs',
    group: 'Reference',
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
      { text: 'Flip Self-test on to mark cards Got it or Review - progress is saved on this device.' },
    ],
  },
  {
    id: 'docs-aws',
    group: 'Reference',
    area: 'Connecting AWS (reference)',
    to: '/docs/aws',
    icon: KeyRound,
    title: 'Read the AWS connection reference',
    summary: 'Exactly which permissions the role uses, the trust policy, and how to revoke access.',
    steps: [
      { text: 'Open Docs → “Connecting your AWS account” (also linked inside the Connect AWS wizard).' },
      { text: 'Read the four cards - No access keys, Read-only, External ID, Revocable - for the security model.' },
      { text: 'Copy the Console AWS account ID and your External ID into your role’s trust policy.' },
      { text: 'Read “Permissions used” for the exact read-only actions the console needs.' },
      { text: 'Follow “How to revoke access” to delete the role/stack and disconnect the console when you are done.' },
    ],
  },
];

/** Required vs optional AWS actions - mirrors the role policy the console generates. */
const REQUIRED_ACTIONS = [
  'sts:GetCallerIdentity',
  'cloudwatch:GetMetricData, ListMetrics',
  'ec2:Describe* (instances, VPCs, subnets, security groups, …)',
  'autoscaling:DescribeAutoScalingGroups, DescribeAutoScalingInstances',
  'elasticloadbalancing:DescribeLoadBalancers, DescribeTargetGroups, DescribeTargetHealth',
  'rds:DescribeDBInstances, DescribeDBClusters',
  'ce:GetCostAndUsage',
];

const OPTIONAL_ACTIONS = [
  'logs:DescribeLogGroups, logs:FilterLogEvents - unlocks the Logs page',
  's3:ListAllMyBuckets, GetBucketLocation, GetBucketVersioning, GetBucketPublicAccessBlock - S3 posture',
  'secretsmanager:ListSecrets - Secrets Manager card',
  'securityhub:DescribeHub, GetFindings - Security Hub findings',
  'guardduty:ListDetectors, GetDetector - Threat detection',
  'cloudwatch:GetMetricStatistics, DescribeAlarms - extra CloudWatch panels',
  'ce:GetCostForecast, GetDimensionValues - cost forecast',
];

/** The exact JSON to paste when editing the optional statement by hand. */
const LOGS_POLICY_JSON = `{
  "Sid": "OptionalReadOnly",
  "Effect": "Allow",
  "Action": [
    "logs:DescribeLogGroups",
    "logs:FilterLogEvents"
  ],
  "Resource": "*"
}`;

interface Problem {
  id: string;
  title: string;
  symptom: string;
  fixes: string[];
}

/** Symptom → fix. Every entry points at the real cause the console reports. */
const PROBLEMS: Problem[] = [
  {
    id: 'blank',
    title: 'A page is blank or went white',
    symptom: 'The URL loads but the screen is empty, usually right after a deploy.',
    fixes: [
      'Hard-refresh the tab (Ctrl + Shift + R, or ⌘ + Shift + R on a Mac) to pull the new build.',
      'If it still fails, the app shows “This page didn’t load” with a Reload button - click Reload.',
      'Close the tab and reopen the URL; a stale cache is the usual cause.',
    ],
  },
  {
    id: 'logs-denied',
    title: 'Logs says “Could not load logs”',
    symptom: 'The Logs page shows a permission error even though the account is connected.',
    fixes: [
      'The connected role is missing two actions: logs:DescribeLogGroups and logs:FilterLogEvents.',
      'Add them in AWS - see the “AWS setup” tab, “Enable CloudWatch Logs”, and follow the click-by-click steps.',
      'Return to the app and press Refresh on the Logs page.',
    ],
  },
  {
    id: 'access-denied',
    title: '“Access denied” on Security / empty S3',
    symptom: 'Some cards on the Security page (and S3) read nothing.',
    fixes: [
      'Those panes need the optional actions, not just the required set.',
      'Attach one more managed policy or add the optional actions to your role policy (see the “AWS setup” tab).',
      'Read “Service read status” on the Security page to see exactly which service was denied.',
    ],
  },
  {
    id: 'no-resources',
    title: '“No resources found” everywhere',
    symptom: 'Metrics and resource tables are empty although the account is connected.',
    fixes: [
      'Check the Region - the console reads one region at a time; confirm it matches where your resources live.',
      'Confirm the account actually has EC2 / ASG / ELB / RDS resources in that region.',
      'Re-test the connection from the Dashboard to be sure sts:AssumeRole still succeeds.',
    ],
  },
  {
    id: 'signed-out',
    title: 'I was signed out automatically',
    symptom: 'The console returns to the login page after a period of inactivity.',
    fixes: [
      'This is the idle-timeout safety feature.',
      'Adjust it under Settings → “Automatic sign-out” (Never up to 2 hours).',
      'Sign back in - your saved connection and preferences remain.',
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
  { keys: 'g then e', label: 'Go to Environments' },
  { keys: 'g then s', label: 'Go to Source' },
  { keys: 'g then x', label: 'Go to Cost Explorer' },
  { keys: 'g then l', label: 'Go to Logs' },
  { keys: 'g then d', label: 'Go to Docs' },
  { keys: 'g then u', label: 'Go to this User Manual' },
];

const FAQ: { id: string; q: string; a: string }[] = [
  {
    id: 'aws',
    q: 'Do I need to give the console access to my AWS account?',
    a: 'Yes - but only through a read-only cross-account IAM role. No credentials are stored; the console assumes the role you create and can only read CloudWatch, Cost Explorer and resource metadata.',
  },
  {
    id: 'data',
    q: 'Is the data shown real or simulated?',
    a: 'Everything is real. Metrics, topology, costs, security findings and logs are read from your connected account and the connected repository. Nothing is fabricated - empty states mean the source genuinely returned nothing.',
  },
  {
    id: 'theme',
    q: 'How do I switch between light and dark?',
    a: 'Use the theme toggle in the top bar, or run “Switch to dark/light theme” from the command palette (⌘ / Ctrl + K). Your choice is remembered on this device.',
  },
  {
    id: 'find',
    q: 'How do I find a page quickly?',
    a: 'Open the command palette with ⌘ / Ctrl + K and type any page, module or document - or use the “g then …” shortcuts listed in the Shortcuts tab.',
  },
  {
    id: 'timeout',
    q: 'Why was I signed out automatically?',
    a: 'For safety, the console signs you out after a period of inactivity. You can adjust the idle timeout under Settings → Automatic sign-out.',
  },
  {
    id: 'logs-perm',
    q: 'Why does the Logs page ask for more permissions?',
    a: 'Logs is optional: reading CloudWatch Logs needs logs:DescribeLogGroups and logs:FilterLogEvents, which are not in the required set. Add them to your role - the “AWS setup” tab shows the exact steps.',
  },
];

/** Persisted checklist state - survives reloads, no store changes needed. */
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
      /* storage may be unavailable (private mode) - progress simply won't persist */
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
        description="Every page of the console, step by step - what to do, where to do it, and how."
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
              Page-by-page
            </TabsTrigger>
            <TabsTrigger value="aws" className="whitespace-nowrap">
              AWS setup
            </TabsTrigger>
            <TabsTrigger value="fix" className="whitespace-nowrap">
              Troubleshooting
            </TabsTrigger>
            <TabsTrigger value="keys" className="whitespace-nowrap">
              Shortcuts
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
                  {completed} of {CHECKLIST.length} steps complete - your progress is saved on this device.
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
                  <p className="text-xs text-muted">
                    The Page-by-page tab has a guide for every screen; each lists the exact buttons and steps.
                  </p>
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

        {/* ── Page-by-page guides ─────────────────────────────────────── */}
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
            <div className="space-y-6">
              {GUIDE_GROUPS.map((group) => {
                const inGroup = guides.filter((guide) => guide.group === group);
                if (inGroup.length === 0) return null;
                return (
                  <section key={group} className="space-y-2">
                    <div className="flex items-center gap-3">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{group}</h2>
                      <span className="h-px flex-1 bg-border" aria-hidden />
                      <Badge tone="neutral">{inGroup.length}</Badge>
                    </div>

                    <Accordion allowMultiple className="rounded-lg border border-border bg-surface px-4">
                      {inGroup.map((guide) => (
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
                              Where: {guide.area}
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
                  </section>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ── AWS setup ───────────────────────────────────────────────── */}
        <TabsContent value="aws" className="space-y-5">
          <Card className="border-brand/30 bg-brand/5">
            <CardContent className="flex flex-col items-start gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-fg">Set the role up once; every page then reads live.</p>
                  <p className="text-xs text-muted">Follow these steps in the AWS Console, then come back and press Refresh.</p>
                </div>
              </div>
              <Link
                to="/connect-aws"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-fg shadow-card transition duration-fast hover:brightness-110 focus-ring"
              >
                Open the wizard <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>1 · Create the read-only role</CardTitle>
              <CardDescription>Do this once per AWS account. The console never stores keys.</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm text-muted">
                {[
                  'In the console, open Connections → Connect AWS; on step 2 click Copy External ID.',
                  'Choose how to create the role: CloudFormation (click Open AWS quick-create), the Terraform snippet, or build the role by hand from the Trust policy tab.',
                  'In AWS, the CloudFormation/Terraform option creates an IAM role named ThreeTierConsoleReadOnly with a read-only policy and your External ID.',
                  'Copy the resulting Role ARN (it looks like arn:aws:iam::<your-account-id>:role/ThreeTierConsoleReadOnly).',
                  'Back in the console step 4, paste the Role ARN, pick your Region, click Test connection until it reads green, then Save connection.',
                ].map((text, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-semibold text-brand-fg">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{text}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2 · Enable CloudWatch Logs (and the other optional panes)</CardTitle>
              <CardDescription>
                The Logs page needs two extra actions. Add them once and the “Could not load logs” error goes away.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 text-sm text-muted">
              <div className="space-y-2">
                <p className="font-medium text-fg">Method A - easiest (attach an AWS-managed policy)</p>
                <ol className="space-y-3">
                  {[
                    'Open the AWS Console, search IAM, and open IAM.',
                    'In the left menu under Access management, open Roles.',
                    'Search for ThreeTierConsoleReadOnly and open it. (If the name differs, use the role from the ARN shown in the console’s Connections page.)',
                    'On the role, open the Permissions tab, click Add permissions, then Attach policies.',
                    'Search CloudWatchLogsReadOnlyAccess, tick its checkbox, then click Add permissions.',
                    'Return to the app, open Logs, and press Refresh - the log groups and events now load.',
                  ].map((text, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-fg">
                        {i + 1}
                      </span>
                      <span className="pt-0.5">{text}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-2 border-t border-border/60 pt-5">
                <p className="font-medium text-fg">Method B - add the two actions to your existing policy</p>
                <ol className="space-y-3">
                  {[
                    'Open the role → Permissions tab → click the ThreeTierConsoleReadOnly policy → Edit.',
                    'Find the “OptionalReadOnly” statement and add the two logs: actions below (keep any actions already there).',
                    'Click Next, then Save changes, and press Refresh on the app’s Logs page.',
                  ].map((text, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-fg">
                        {i + 1}
                      </span>
                      <span className="pt-0.5">{text}</span>
                    </li>
                  ))}
                </ol>
                <CodeBlock code={LOGS_POLICY_JSON} lang="json" filename="logs-permissions.json" maxHeight="18rem" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3 · Permissions the console uses</CardTitle>
              <CardDescription>Only Get / List / Describe calls - the role can never change anything.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Required (always)</p>
                <ul className="space-y-1.5 text-sm text-muted">
                  {REQUIRED_ACTIONS.map((a) => (
                    <li key={a} className="flex gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
                      <span className="font-mono text-xs">{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Optional (unlock more panes)</p>
                <ul className="space-y-1.5 text-sm text-muted">
                  {OPTIONAL_ACTIONS.map((a) => (
                    <li key={a} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                      <span className="text-xs">{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand" aria-hidden /> 4 · Revoke access later
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm text-muted">
                {[
                  'Delete the CloudFormation stack you created (for example ThreeTierConsoleReadOnly) - this removes the IAM role.',
                  'If you built it with Terraform, run terraform destroy on that module.',
                  'In the console, open Connections and choose Disconnect to clear the stored role ARN.',
                  'Verify: authentication for the role now fails and the console returns to the empty “Connect AWS” state.',
                ].map((text, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-fg">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{text}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Troubleshooting ─────────────────────────────────────────── */}
        <TabsContent value="fix">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-muted" aria-hidden />
                <CardTitle>Troubleshooting</CardTitle>
              </div>
              <CardDescription>Common problems - and the exact fix for each.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion allowMultiple>
                {PROBLEMS.map((problem) => (
                  <AccordionItem key={problem.id} id={problem.id} title={problem.title} subtitle={problem.symptom}>
                    <ol className="space-y-3">
                      {problem.fixes.map((fix, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-fg">
                            {i + 1}
                          </span>
                          <span>{fix}</span>
                        </li>
                      ))}
                    </ol>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Shortcuts ───────────────────────────────────────────────── */}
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
