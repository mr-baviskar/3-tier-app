import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookMarked,
  Boxes,
  Check,
  ChevronRight,
  Cpu,
  Database,
  FileCode2,
  Fingerprint,
  GitCompareArrows,
  Globe,
  HelpCircle,
  KeyRound,
  Layers,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Network,
  PlugZap,
  ShieldCheck,
  Terminal,
  Waypoints,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { Avatar } from '@/components/common/Avatar';
import { useAuth } from '@/lib/auth';
import { Container } from '@/components/common/Container';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { InfiniteSlider } from '@/components/smoothui/infinite-slider';
import { Reveal, ScrollProgress } from '@/components/common/Reveal';
import { REPO_URL } from '@/components/layout/Sidebar';
import { cn } from '@/lib/utils';

/**
 * The scroll-driven 3-D walk is below the fold and only ever needed after the
 * first paint, so its code is loaded lazily — the hero renders without waiting
 * for it. The fallback reserves roughly the same vertical space so the page
 * never jumps when the scene arrives.
 */
const ThreeScene = lazy(() =>
  import('@/components/landing/ThreeScene').then((m) => ({ default: m.ThreeScene })),
);

/* -------------------------------------------------------------------------- */
/* Copy                                                                        */
/* -------------------------------------------------------------------------- */

const NAV: { href: string; label: string; description: string; icon: LucideIcon }[] = [
  { href: '#architecture', label: 'Architecture', description: 'The three tiers and the AWS services', icon: Network },
  { href: '#features', label: 'Features', description: 'Metrics, topology, modules and cost', icon: Boxes },
  { href: '#how', label: 'How it works', description: 'Connect a read-only AWS role in four steps', icon: Terminal },
  { href: '#security', label: 'Security', description: 'External ID, least privilege, no stored keys', icon: ShieldCheck },
  { href: '#faq', label: 'FAQ', description: 'Answers to the questions people ask', icon: HelpCircle },
];

/** One card per tier of the architecture this console is built for. */
const TIERS: { icon: LucideIcon; tier: string; title: string; body: string }[] = [
  {
    icon: Globe,
    tier: 'Presentation tier',
    title: 'Edge & web layer',
    body: 'Route 53, CloudFront and the Application Load Balancer, shown as a pannable topology you can cross-reference against the Terraform that builds it.',
  },
  {
    icon: Cpu,
    tier: 'Application tier',
    title: 'Compute layer',
    body: 'Auto Scaling groups and their instances, with CloudWatch CPU, request and error metrics for the time window you pick.',
  },
  {
    icon: Database,
    tier: 'Data tier',
    title: 'Database layer',
    body: 'RDS / Aurora instances and connection pressure, with describe data straight from your account — never a stand-in.',
  },
];

const CAPABILITIES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Activity,
    title: 'Live metrics dashboard',
    body: 'CPU, requests, latency, error rate and RDS connections, read from CloudWatch for the range you choose.',
  },
  {
    icon: Network,
    title: 'Topology from your resources',
    body: 'A diagram built from real Terraform state or AWS describe calls: Route 53 → CloudFront → ALB → ASG → RDS.',
  },
  {
    icon: Boxes,
    title: 'Terraform module explorer',
    body: 'Upload your .tf module and browse inputs, outputs and dependencies with syntax-highlighted HCL.',
  },
  {
    icon: GitCompareArrows,
    title: 'Environment diffing',
    body: 'Compare two uploaded or connected environments side by side and see only the differences that matter.',
  },
  {
    icon: Terminal,
    title: 'API sandbox',
    body: 'Send real requests through a server-side proxy and keep a history of exactly what you called.',
  },
  {
    icon: BarChart3,
    title: 'Cost from Cost Explorer',
    body: 'Spend and forecast read from the AWS Cost Explorer API when the read-only role includes it.',
  },
];

const STEPS = [
  { n: '01', title: 'Create your account', body: 'Create an account with your email. No AWS details are needed yet.' },
  { n: '02', title: 'Copy your External ID', body: 'The console generates a unique ID to paste into the role trust policy.' },
  { n: '03', title: 'Create the read-only role', body: 'Use the CloudFormation quick-create link or the Terraform snippet — read access only.' },
  { n: '04', title: 'Verify and go live', body: 'Paste the Role ARN; the console runs a live sts:AssumeRole before any data is shown.' },
];

const TRUST = [
  { icon: LockKeyhole, label: 'sts:AssumeRole with an ExternalId condition' },
  { icon: Database, label: 'CloudWatch, EC2/ASG/ELB/RDS describe and Cost Explorer read' },
  { icon: Layers, label: 'Short-lived credentials held server-side only' },
];

/** Honest facts about how the console is built — not sampled metrics. */
const FACTS = [
  { value: '0', label: 'Long-lived AWS keys stored' },
  { value: 'Read-only', label: 'IAM policy by construction' },
  { value: '3 tiers', label: 'Presentation, application, data' },
  { value: '30–60s', label: 'Refresh while the tab is visible' },
];

const SECURITY = [
  { icon: KeyRound, title: 'No access keys, ever', body: 'You create a role that trusts the app account. Your long-lived keys are never asked for or stored.' },
  { icon: Fingerprint, title: 'External ID binding', body: 'A per-user External ID is enforced in the trust policy, closing the confused-deputy gap.' },
  { icon: ShieldCheck, title: 'Read-only by construction', body: 'The policy grants describe and read actions only — no create, update or delete is possible.' },
  { icon: LockKeyhole, title: 'Short-lived credentials', body: 'AssumeRole sessions are held server-side, scoped to your account, and dropped when they expire.' },
];

const FAQ = [
  {
    q: 'Do you ask for my AWS access keys?',
    a: 'Never. You create a read-only IAM role that trusts the app account with a unique External ID. The console only ever receives short-lived, assumed credentials and they stay server-side.',
  },
  {
    q: 'What can the console read?',
    a: 'CloudWatch metrics, describe calls for EC2, Auto Scaling, Elastic Load Balancing and RDS, and Cost Explorer. There are no write actions in the policy at all.',
  },
  {
    q: 'What do I see before I connect an account?',
    a: 'An honest empty state on every screen with a clear action to connect AWS or upload Terraform files. No invented metrics, logs or costs are ever shown.',
  },
  {
    q: 'How do I revoke access?',
    a: 'Delete the role or remove the trust relationship. There is nothing to uninstall and no agent runs inside your account.',
  },
  {
    q: 'Does it work on a phone?',
    a: 'Yes. Every page is built to work from a 320px foldable through to a 4K display, with no horizontal scrolling.',
  },
];

/* -------------------------------------------------------------------------- */
/* Pieces                                                                      */
/* -------------------------------------------------------------------------- */

/** The request path, each stage carrying the detail revealed when it is picked. */
const PIPELINE: {
  icon: LucideIcon;
  label: string;
  sub: string;
  tier: string;
  service: string;
  blurb: string;
}[] = [
  {
    icon: Globe,
    label: 'Route 53',
    sub: 'DNS',
    tier: 'Presentation tier',
    service: 'Amazon Route 53',
    blurb: 'Latency-based routing and health checks resolve the hostname before a request ever reaches an instance.',
  },
  {
    icon: Waypoints,
    label: 'CloudFront',
    sub: 'CDN',
    tier: 'Presentation tier',
    service: 'Amazon CloudFront',
    blurb: 'The CDN terminates TLS at the edge and keeps static assets cached close to the visitor.',
  },
  {
    icon: Network,
    label: 'ALB',
    sub: 'L7',
    tier: 'Presentation tier',
    service: 'Application Load Balancer',
    blurb: 'Layer-7 routing spreads traffic across healthy targets and owns the inbound security group.',
  },
  {
    icon: Cpu,
    label: 'ASG',
    sub: 'EC2',
    tier: 'Application tier',
    service: 'EC2 Auto Scaling',
    blurb: 'The Auto Scaling group adds or removes instances from CloudWatch metrics and target health.',
  },
  {
    icon: Database,
    label: 'RDS',
    sub: 'SQL',
    tier: 'Data tier',
    service: 'Amazon RDS (Multi-AZ)',
    blurb: 'A Multi-AZ database holds the state, with connection pressure surfaced next to CPU and latency.',
  },
];

const AWS_SERVICES: { icon: LucideIcon; label: string }[] = [
  { icon: Globe, label: 'Route 53' },
  { icon: Waypoints, label: 'CloudFront' },
  { icon: Layers, label: 'S3' },
  { icon: Network, label: 'Application Load Balancer' },
  { icon: Cpu, label: 'EC2 Auto Scaling' },
  { icon: Database, label: 'RDS Multi-AZ' },
  { icon: Boxes, label: 'VPC & subnets' },
  { icon: Network, label: 'NAT Gateway' },
  { icon: Activity, label: 'CloudWatch' },
  { icon: ShieldCheck, label: 'IAM' },
  { icon: KeyRound, label: 'Secrets Manager' },
  { icon: FileCode2, label: 'CloudFormation' },
];

/**
 * Interactive request path, laid out as a vertical flow so it reads as a real
 * three-tier stack and fits beside the headline on large screens without
 * pushing the hero past the fold. Every stage is a real button (keyboard and
 * `aria-pressed` included) and the active one expands in place with its detail.
 */
function ArchitectureExplorer() {
  const [active, setActive] = useState(0);

  return (
    <div className="rounded-lg border border-border bg-surface p-3 shadow-card sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">The stack this console runs</p>
        <span className="text-[11px] text-muted">Select a tier to inspect it</span>
      </div>

      <ol className="m-0 list-none space-y-1.5 p-0" aria-label="Architecture tiers">
        {PIPELINE.map((stage, i) => {
          const isActive = active === i;
          return (
            <li key={stage.label}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-pressed={isActive}
                className={cn(
                  'group flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left transition duration-fast focus-ring',
                  isActive
                    ? 'border-brand bg-brand/10'
                    : 'border-border bg-surface hover:border-brand/40 hover:bg-surface-2',
                )}
              >
                <span
                  className={cn(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-md transition',
                    isActive ? 'bg-brand/15 text-brand' : 'bg-surface-2 text-muted group-hover:text-brand',
                  )}
                >
                  <stage.icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-1.5">
                    <span className="truncate text-sm font-semibold leading-tight text-fg">{stage.label}</span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted">{stage.sub}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] leading-tight text-muted">{stage.service}</span>
                </span>
                <ChevronRight
                  className={cn(
                    'h-4 w-4 shrink-0 text-muted transition-transform duration-base',
                    isActive && 'rotate-90 text-brand',
                  )}
                  aria-hidden
                />
              </button>
              {isActive && (
                <div className="mt-1.5 rounded-md border border-border bg-surface-2 p-3 animate-fade" aria-live="polite">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{stage.tier}</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-muted">{stage.blurb}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-3 text-[11px] text-muted">
        Drawn from your own AWS resources once connected — never made-up numbers.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                        */
/* -------------------------------------------------------------------------- */

export default function LandingPage() {
  const { status, user } = useAuth();
  const signedIn = status === 'authenticated' && Boolean(user);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('#architecture');
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);

  // Accurate browser-tab title for the public landing page.
  useEffect(() => {
    document.title = 'AWS Three-Tier Console — understand and operate your architecture';
  }, []);

  // Tuck a soft shadow under the header once the page has been scrolled, so the
  // bar separates from the content without a heavy always-on border.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-spy: light up the nav link for the section crossing the viewport
  // centre, so the bar always shows where the visitor is on the page.
  useEffect(() => {
    const sections = NAV.map((n) => document.getElementById(n.href.slice(1))).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (seen) setActive(`#${seen.target.id}`);
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: [0, 0.25, 0.5, 1] },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  // While the mobile menu is open: move focus into the panel, close on Escape,
  // and auto-close if the viewport grows to desktop (the panel is mobile-only).
  useEffect(() => {
    if (!menuOpen) return;
    menuPanelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const mq = window.matchMedia('(min-width: 1024px)');
    const onViewport = () => {
      if (mq.matches) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onViewport);
    return () => {
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onViewport);
    };
  }, [menuOpen]);

  return (
    <div className="min-h-dvh bg-bg">
      {/* Keyboard users can jump straight past the bar. */}
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:border focus:border-border focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-fg focus:shadow-pop"
      >
        Skip to content
      </a>
      <ScrollProgress />
      {/* ------------------------------------------------------------- Header */}
      <header
        className={cn(
          'sticky top-0 z-40 border-b border-border bg-surface pt-[env(safe-area-inset-top)] transition-shadow duration-base',
          scrolled && 'shadow-card',
        )}
      >
        <Container width="landing" className="flex h-14 items-center gap-3">
          <Link to="/welcome" className="flex min-w-0 items-center gap-2.5 focus-ring">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand text-xs font-semibold text-brand-fg">
              3T
            </span>
            <span className="truncate whitespace-nowrap text-sm font-semibold">Three-Tier</span>
          </Link>

          <nav className="ml-8 hidden items-center gap-6 text-sm text-muted lg:flex" aria-label="Landing">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={active === item.href ? 'true' : undefined}
                className={cn(
                  'group relative whitespace-nowrap py-1 transition-colors duration-base focus-ring',
                  active === item.href ? 'text-fg' : 'text-muted hover:text-fg',
                )}
              >
                {item.label}
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-x-0 -bottom-0.5 h-0.5 origin-left rounded-full bg-brand transition-transform duration-base ease-[var(--ease-soft)]',
                    active === item.href ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                  )}
                />
              </a>
            ))}
            <Link
              to="/manual"
              className="whitespace-nowrap py-1 text-muted transition-colors duration-base hover:text-fg focus-ring"
            >
              User Manual
            </Link>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            {signedIn ? (
              <>
                <Link
                  to="/"
                  className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-brand px-3.5 text-sm font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring sm:inline-flex"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden />
                  Open console
                </Link>
                <AccountMenu />
              </>
            ) : status === 'loading' ? (
              <span className="hidden h-9 w-28 animate-pulse rounded-md bg-surface-2 sm:block" aria-hidden />
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden h-9 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-muted transition duration-base hover:bg-surface-2 hover:text-fg focus-ring sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="hidden h-9 items-center whitespace-nowrap rounded-md bg-brand px-3.5 text-sm font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring sm:inline-flex"
                >
                  Get started
                </Link>
              </>
            )}
            <Tooltip content={menuOpen ? 'Close the navigation menu' : 'Open the navigation menu'}>
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-controls="landing-menu"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted transition duration-base hover:bg-surface-2 hover:text-fg focus-ring lg:hidden"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </Tooltip>
          </div>
        </Container>

        {menuOpen && (
          <div className="lg:hidden">
            {/* Dimmed backdrop below the header; tapping anywhere on it closes
                the menu. Absolutely positioned so the header keeps its height. */}
            <button
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              onClick={() => setMenuOpen(false)}
              className="absolute inset-x-0 top-full z-30 h-dvh cursor-default bg-black/40 animate-fade focus:outline-none"
            />
            {/* Floating panel: it overlays the page instead of pushing it down,
                so opening the menu never reflows the content behind it. */}
            <div
              id="landing-menu"
              ref={menuPanelRef}
              tabIndex={-1}
              className="absolute inset-x-0 top-full z-40 border-b border-border bg-surface shadow-pop animate-fade focus:outline-none"
            >
              <Container width="landing" className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto py-3">
                <nav className="grid gap-1" aria-label="Landing, mobile">
                  {NAV.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="tap-target flex items-start gap-3 rounded-md px-3 py-2.5 transition hover:bg-surface-2 focus-ring"
                    >
                      <span
                        aria-hidden
                        className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-surface-2 text-brand"
                      >
                        <item.icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-fg">{item.label}</span>
                        <span className="block text-xs text-muted">{item.description}</span>
                      </span>
                    </a>
                  ))}
                  <Link
                    to="/manual"
                    onClick={() => setMenuOpen(false)}
                    className="tap-target flex items-start gap-3 rounded-md px-3 py-2.5 transition hover:bg-surface-2 focus-ring"
                  >
                    <span
                      aria-hidden
                      className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-surface-2 text-brand"
                    >
                      <BookMarked className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-fg">User Manual</span>
                      <span className="block text-xs text-muted">Step-by-step guide to every part of the console</span>
                    </span>
                  </Link>
                </nav>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
                  {signedIn ? (
                    <>
                      <Link
                        to="/settings"
                        onClick={() => setMenuOpen(false)}
                        className="tap-target flex items-center justify-center rounded-md border border-border px-3 py-2.5 text-sm font-medium text-fg transition hover:bg-surface-2 focus-ring"
                      >
                        Account
                      </Link>
                      <Link
                        to="/"
                        onClick={() => setMenuOpen(false)}
                        className="tap-target flex items-center justify-center gap-1.5 rounded-md bg-brand px-3 py-2.5 text-sm font-medium text-brand-fg transition hover:brightness-110 focus-ring"
                      >
                        <LayoutDashboard className="h-4 w-4" aria-hidden />
                        Open console
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setMenuOpen(false)}
                        className="tap-target flex items-center justify-center rounded-md border border-border px-3 py-2.5 text-sm font-medium text-fg transition hover:bg-surface-2 focus-ring"
                      >
                        Sign in
                      </Link>
                      <Link
                        to="/signup"
                        onClick={() => setMenuOpen(false)}
                        className="tap-target flex items-center justify-center rounded-md bg-brand px-3 py-2.5 text-sm font-medium text-brand-fg transition hover:brightness-110 focus-ring"
                      >
                        Get started
                      </Link>
                    </>
                  )}
                </div>
              </Container>
            </div>
          </div>
        )}
      </header>

      <main id="content" tabIndex={-1}>
        {/* ------------------------------------------------------------- Hero */}
        <section className="border-b border-border">
          <Container
            width="landing"
            className="grid items-center gap-10 py-8 sm:py-12 lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16"
          >
            <Reveal className="mx-auto flex w-full min-w-0 max-w-xl flex-col items-center text-center lg:mx-0 lg:max-w-none lg:items-start lg:text-left">
              <Badge tone="neutral">AWS three-tier observability</Badge>
              <h1 className="mt-5 text-fluid-display font-semibold text-fg lg:mt-6">
                A clearer way to run your three-tier AWS stack.
              </h1>
              <p className="mt-4 max-w-2xl text-fluid-body text-muted lg:mt-5">
                Metrics, topology, Terraform modules, environment diffs and cost in one read-only console. Connect your
                own account with an External ID — no access keys, no write access, revoke any time.
              </p>
              {signedIn && user ? (
                <>
                  <div className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-3.5 text-sm shadow-card">
                    <Avatar name={user.fullName} email={user.email} src={user.avatarUrl} size={26} />
                    <span className="text-muted">
                      Signed in as <span className="font-medium text-fg">{user.fullName ?? user.email}</span>
                    </span>
                  </div>
                  <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                    <Link
                      to="/"
                      className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md bg-brand px-6 text-base font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring"
                    >
                      Open the console <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                    <Link
                      to="/connect-aws"
                      className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md border border-border px-6 text-base font-medium text-fg transition duration-base hover:bg-surface-2 focus-ring"
                    >
                      <PlugZap className="h-4 w-4" aria-hidden /> Connect your AWS account
                    </Link>
                  </div>
                </>
              ) : (
                <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <Link
                    to="/signup"
                    className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md bg-brand px-6 text-base font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring"
                  >
                    Create your account <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md border border-border px-6 text-base font-medium text-fg transition duration-base hover:bg-surface-2 focus-ring"
                  >
                    Sign in to the console
                  </Link>
                </div>
              )}
              <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted lg:justify-start">
                {['No credit card', 'Read-only AWS role (External ID)', 'Revoke access any time'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-success" aria-hidden /> {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/manual"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand transition duration-base hover:underline focus-ring"
              >
                <BookMarked className="h-4 w-4" aria-hidden /> Read the user manual
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Reveal>

            {/* The interactive stack sits beside the headline on large screens so
                the whole hero fits one viewport. Below `lg` it moves to its own
                section (see below) so the hero stays a clean single screen. */}
            <Reveal delay={0.12} className="hidden w-full min-w-0 lg:block">
              <ArchitectureExplorer />
            </Reveal>
          </Container>
        </section>

        {/* On phones and tablets the interactive stack gets its own section so
            the hero above never has to be scrolled to be seen in full. */}
        <section className="border-b border-border lg:hidden" aria-label="The stack this console runs">
          <Container width="landing" className="py-10">
            <Reveal>
              <ArchitectureExplorer />
            </Reveal>
          </Container>
        </section>

        {/* ---------------------------------------------- Scroll-driven 3D walk */}
        <Suspense fallback={<div className="min-h-[60vh] border-b border-border bg-bg" aria-hidden />}>
          <ThreeScene />
        </Suspense>

        {/* ------------------------------------------------- AWS services band */}
        <section className="border-b border-border bg-surface-2 py-8" aria-label="AWS services used by the stack">
          <Container width="landing" className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            The AWS services, explained in one place
          </Container>
          <InfiniteSlider
            gap={48}
            speed={44}
            speedOnHover={18}
            className="[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
          >
            {AWS_SERVICES.map((s) => (
              <span
                key={s.label}
                className="flex shrink-0 items-center gap-2.5 py-1 text-sm font-medium text-muted transition-colors duration-base hover:text-fg"
              >
                <s.icon className="h-4 w-4 shrink-0 text-brand" aria-hidden />
                <span className="whitespace-nowrap">{s.label}</span>
              </span>
            ))}
          </InfiniteSlider>
        </section>

        {/* ------------------------------------------------------------ Facts */}
        <section className="border-b border-border">
          <Container width="landing" className="grid grid-cols-2 gap-6 py-10 lg:grid-cols-4">
            {FACTS.map((m, i) => (
              <Reveal key={m.label} delay={i * 0.08}>
                <p className="text-2xl font-semibold text-fg sm:text-3xl">{m.value}</p>
                <p className="mt-1 text-sm text-muted">{m.label}</p>
              </Reveal>
            ))}
          </Container>
        </section>

        {/* -------------------------------------------------- Three-tier story */}
        <section id="features" className="scroll-mt-20 border-b border-border">
          <Container width="landing" className="py-16">
            <Reveal>
              <h2 className="text-fluid-h2 font-semibold text-fg">The three tiers, one console</h2>
              <p className="mt-2 max-w-2xl text-muted">
                Presentation, application and data — each with the metrics and Terraform that describe it.
              </p>
            </Reveal>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {TIERS.map((t, i) => (
                <Reveal key={t.title} delay={i * 0.08}>
                  <Card className="h-full p-5">
                    <span className="grid h-10 w-10 place-items-center rounded-md bg-brand/10 text-brand">
                      <t.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">{t.tier}</p>
                    <h3 className="mt-1 text-base font-semibold text-fg">{t.title}</h3>
                    <p className="mt-1.5 text-sm text-muted">{t.body}</p>
                  </Card>
                </Reveal>
              ))}
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((f, i) => (
                <Reveal key={f.title} delay={(i % 3) * 0.08}>
                  <div className="flex h-full gap-3 rounded-lg border border-border bg-surface p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-brand">
                      <f.icon className="h-4.5 w-4.5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-fg">{f.title}</h3>
                      <p className="mt-1 text-sm text-muted">{f.body}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </Container>
        </section>

        {/* ------------------------------------------------------ How it works */}
        <section id="how" className="scroll-mt-20 border-b border-border bg-surface-2">
          <Container width="landing" className="py-16">
            <Reveal>
              <div className="flex flex-wrap items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-brand" aria-hidden />
                <h2 className="text-fluid-h2 font-semibold text-fg">Connect your AWS account in four steps</h2>
              </div>
              <p className="mt-2 max-w-2xl text-muted">
                You keep the keys; the console gets a revocable, read-only view. The whole handshake is deliberately
                boring and inspectable.
              </p>
            </Reveal>

            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.n} className="h-full">
                  <Reveal delay={i * 0.07} className="h-full rounded-lg border border-border bg-surface p-5">
                    <span className="font-mono text-sm font-semibold text-brand">{s.n}</span>
                    <h3 className="mt-3 text-sm font-semibold text-fg">{s.title}</h3>
                    <p className="mt-1 text-sm text-muted">{s.body}</p>
                  </Reveal>
                </li>
              ))}
            </ol>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {TRUST.map((r) => (
                <div key={r.label} className="flex items-center gap-3 text-sm text-muted">
                  <r.icon className="h-4 w-4 shrink-0 text-brand" aria-hidden />
                  {r.label}
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* --------------------------------------------------------- Security */}
        <section id="security" className="scroll-mt-20 border-b border-border">
          <Container width="landing" className="grid gap-10 py-16 lg:grid-cols-2 lg:items-center">
            <Reveal className="min-w-0">
              <Badge tone="neutral">Security model</Badge>
              <h2 className="mt-4 text-fluid-h2 font-semibold text-fg">Built to be handed a read-only key</h2>
              <p className="mt-2 text-muted">
                The console is designed so the worst case is still harmless. Least privilege is not a slogan here — it
                is the trust policy.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {SECURITY.map((s) => (
                  <div key={s.title} className="flex gap-3">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand/10 text-brand">
                      <s.icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-fg">{s.title}</h3>
                      <p className="mt-0.5 text-sm text-muted">{s.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.12} className="min-w-0">
              <Card className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-4 py-2.5">
                  <LockKeyhole className="h-3.5 w-3.5 text-muted" aria-hidden />
                  <span className="font-mono text-xs text-muted">trust-policy.json</span>
                </div>
                <pre className="scroll-x p-4 font-mono text-xs leading-relaxed text-muted">
                  <code>{`{
  "Effect": "Allow",
  "Principal": { "AWS": "arn:aws:iam::<app-account>:root" },
  "Action": "sts:AssumeRole",
  "Condition": {
    "StringEquals": {
      "sts:ExternalId": "<your-unique-external-id>"
    }
  }
}`}</code>
                </pre>
                <p className="border-t border-border px-4 py-2 text-[11px] text-muted">
                  Plus a read-only policy: CloudWatch, EC2/ASG/ELB/RDS describe and Cost Explorer read.
                </p>
              </Card>
            </Reveal>
          </Container>
        </section>

        {/* -------------------------------------------------------------- FAQ */}
        <section id="faq" className="scroll-mt-20 border-b border-border bg-surface-2">
          <Container width="prose" className="py-16">
            <Reveal>
              <h2 className="text-fluid-h2 font-semibold text-fg">Questions people actually ask</h2>
            </Reveal>
            <div className="mt-8 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
              {FAQ.map((item, i) => (
                <Reveal key={item.q} delay={i * 0.05}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 text-sm font-medium text-fg transition duration-base hover:bg-surface-2 focus-ring [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted transition duration-base group-open:rotate-45">
                        <span className="text-base leading-none">+</span>
                      </span>
                    </summary>
                    <p className="px-4 pb-4 text-sm text-muted">{item.a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </Container>
        </section>

        {/* -------------------------------------------------------------- CTA */}
        <section className="border-b border-border">
          <Container width="landing" className="py-20 text-center">
            <Reveal>
              <h2 className="text-fluid-h2 font-semibold text-fg">Ready to see it with your own data?</h2>
              <p className="mx-auto mt-2 max-w-xl text-muted">
                Create an account, connect a read-only role, and the console fills in from your real AWS account.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/signup"
                  className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md bg-brand px-6 text-base font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring"
                >
                  Create your account <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md border border-border px-6 text-base font-medium text-fg transition duration-base hover:bg-surface-2 focus-ring"
                >
                  View the source on GitHub
                </a>
              </div>
            </Reveal>
          </Container>
        </section>
      </main>

      {/* ----------------------------------------------------------- Footer */}
      <footer className="border-b border-border">
        <Container width="landing" className="py-10">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-md bg-brand text-xs font-semibold text-brand-fg">
                  3T
                </span>
                <span className="text-sm font-semibold">Three-Tier Console</span>
              </div>
              <p className="max-w-xs text-xs text-muted">
                An open, read-only console for AWS three-tier architectures. MIT licensed.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Product</p>
              <ul className="mt-3 space-y-2 text-sm">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="text-muted transition hover:text-fg focus-ring">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Account</p>
              <ul className="mt-3 space-y-2 text-sm">
                {signedIn ? (
                  <>
                    <li>
                      <Link to="/" className="text-muted transition hover:text-fg focus-ring">
                        Open console
                      </Link>
                    </li>
                    <li>
                      <Link to="/settings" className="text-muted transition hover:text-fg focus-ring">
                        Account settings
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className="text-muted transition hover:text-fg focus-ring">
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link to="/signup" className="text-muted transition hover:text-fg focus-ring">
                        Create account
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <Link to="/forgot-password" className="text-muted transition hover:text-fg focus-ring">
                    Reset password
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Resources</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a href={REPO_URL} target="_blank" rel="noreferrer" className="text-muted transition hover:text-fg focus-ring">
                    GitHub repository
                  </a>
                </li>
                <li>
                  <a href="#how" className="text-muted transition hover:text-fg focus-ring">
                    AWS setup guide
                  </a>
                </li>
                <li>
                  <Link to="/manual" className="text-muted transition hover:text-fg focus-ring">
                    User Manual
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <p className="mt-8 border-t border-border pt-6 text-xs text-muted">
            Not affiliated with Amazon Web Services. AWS and the service names are trademarks of Amazon.com, Inc.
          </p>
        </Container>
      </footer>
    </div>
  );
}
