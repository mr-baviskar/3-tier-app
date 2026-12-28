import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookMarked,
  Boxes,
  Check,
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
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { useAuth } from '@/lib/auth';
import { Container } from '@/components/common/Container';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { InfiniteSlider } from '@/components/smoothui/infinite-slider';
import { Reveal, ScrollProgress } from '@/components/common/Reveal';
import { REPO_URL } from '@/components/layout/Sidebar';
import { useI18n, type TranslationKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/**
 * The scroll-driven 3-D walk is below the fold and only ever needed after the
 * first paint, so its code is loaded lazily - the hero renders without waiting
 * for it. The fallback reserves roughly the same vertical space so the page
 * never jumps when the scene arrives.
 */
const ThreeScene = lazy(() =>
  import('@/components/landing/ThreeScene').then((m) => ({ default: m.ThreeScene })),
);

/* -------------------------------------------------------------------------- */
/* Copy                                                                        */
/* -------------------------------------------------------------------------- */

const NAV: { href: string; labelKey: TranslationKey; descKey: TranslationKey; icon: LucideIcon }[] = [
  { href: '#architecture', labelKey: 'nav.architecture', descKey: 'nav.architectureDesc', icon: Network },
  { href: '#features', labelKey: 'nav.features', descKey: 'nav.featuresDesc', icon: Boxes },
  { href: '#how', labelKey: 'nav.how', descKey: 'nav.howDesc', icon: Terminal },
  { href: '#security', labelKey: 'nav.security', descKey: 'nav.securityDesc', icon: ShieldCheck },
  { href: '#faq', labelKey: 'nav.faq', descKey: 'nav.faqDesc', icon: HelpCircle },
];

/** One card per tier of the architecture this console is built for. */
const TIERS: { icon: LucideIcon; tierKey: TranslationKey; titleKey: TranslationKey; bodyKey: TranslationKey }[] = [
  {
    icon: Globe,
    tierKey: 'explorer.tier.presentation',
    titleKey: 'tiers.presentation.title',
    bodyKey: 'tiers.presentation.body',
  },
  {
    icon: Cpu,
    tierKey: 'explorer.tier.application',
    titleKey: 'tiers.application.title',
    bodyKey: 'tiers.application.body',
  },
  {
    icon: Database,
    tierKey: 'explorer.tier.data',
    titleKey: 'tiers.data.title',
    bodyKey: 'tiers.data.body',
  },
];

const CAPABILITIES: { icon: LucideIcon; titleKey: TranslationKey; bodyKey: TranslationKey }[] = [
  { icon: Activity, titleKey: 'cap.metrics.title', bodyKey: 'cap.metrics.body' },
  { icon: Network, titleKey: 'cap.topology.title', bodyKey: 'cap.topology.body' },
  { icon: Boxes, titleKey: 'cap.modules.title', bodyKey: 'cap.modules.body' },
  { icon: GitCompareArrows, titleKey: 'cap.diff.title', bodyKey: 'cap.diff.body' },
  { icon: Terminal, titleKey: 'cap.sandbox.title', bodyKey: 'cap.sandbox.body' },
  { icon: BarChart3, titleKey: 'cap.cost.title', bodyKey: 'cap.cost.body' },
];

const STEPS: { n: string; titleKey: TranslationKey; bodyKey: TranslationKey }[] = [
  { n: '01', titleKey: 'step.1.title', bodyKey: 'step.1.body' },
  { n: '02', titleKey: 'step.2.title', bodyKey: 'step.2.body' },
  { n: '03', titleKey: 'step.3.title', bodyKey: 'step.3.body' },
  { n: '04', titleKey: 'step.4.title', bodyKey: 'step.4.body' },
];

const TRUST: { icon: LucideIcon; labelKey: TranslationKey }[] = [
  { icon: LockKeyhole, labelKey: 'how.trust1' },
  { icon: Database, labelKey: 'how.trust2' },
  { icon: Layers, labelKey: 'how.trust3' },
];

/** Honest facts about how the console is built - not sampled metrics. */
const FACTS: { valueKey?: TranslationKey; valueText?: string; labelKey: TranslationKey }[] = [
  { valueText: '0', labelKey: 'facts.keysLabel' },
  { valueKey: 'facts.readOnly', labelKey: 'facts.iamLabel' },
  { valueKey: 'facts.tiersValue', labelKey: 'facts.tiersLabel' },
  { valueText: '30–60s', labelKey: 'facts.refreshLabel' },
];

const SECURITY: { icon: LucideIcon; titleKey: TranslationKey; bodyKey: TranslationKey }[] = [
  { icon: KeyRound, titleKey: 'security.keys.title', bodyKey: 'security.keys.body' },
  { icon: Fingerprint, titleKey: 'security.externalId.title', bodyKey: 'security.externalId.body' },
  { icon: ShieldCheck, titleKey: 'security.readonly.title', bodyKey: 'security.readonly.body' },
  { icon: LockKeyhole, titleKey: 'security.shortLived.title', bodyKey: 'security.shortLived.body' },
];

const FAQ: { qKey: TranslationKey; aKey: TranslationKey }[] = [
  { qKey: 'faq.q1', aKey: 'faq.a1' },
  { qKey: 'faq.q2', aKey: 'faq.a2' },
  { qKey: 'faq.q3', aKey: 'faq.a3' },
  { qKey: 'faq.q4', aKey: 'faq.a4' },
  { qKey: 'faq.q5', aKey: 'faq.a5' },
];

/* -------------------------------------------------------------------------- */
/* Pieces                                                                      */
/* -------------------------------------------------------------------------- */

/** The request path, each stage carrying the detail revealed when it is picked. */
const PIPELINE: {
  icon: LucideIcon;
  label: string;
  sub: string;
  tierKey: TranslationKey;
  service: string;
  blurbKey: TranslationKey;
}[] = [
  {
    icon: Globe,
    label: 'Route 53',
    sub: 'DNS',
    tierKey: 'explorer.tier.presentation',
    service: 'Amazon Route 53',
    blurbKey: 'explorer.route53.blurb',
  },
  {
    icon: Waypoints,
    label: 'CloudFront',
    sub: 'CDN',
    tierKey: 'explorer.tier.presentation',
    service: 'Amazon CloudFront',
    blurbKey: 'explorer.cloudfront.blurb',
  },
  {
    icon: Network,
    label: 'ALB',
    sub: 'L7',
    tierKey: 'explorer.tier.presentation',
    service: 'Application Load Balancer',
    blurbKey: 'explorer.alb.blurb',
  },
  {
    icon: Cpu,
    label: 'ASG',
    sub: 'EC2',
    tierKey: 'explorer.tier.application',
    service: 'EC2 Auto Scaling',
    blurbKey: 'explorer.asg.blurb',
  },
  {
    icon: Database,
    label: 'RDS',
    sub: 'SQL',
    tierKey: 'explorer.tier.data',
    service: 'Amazon RDS (Multi-AZ)',
    blurbKey: 'explorer.rds.blurb',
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

/** Static connector between flow nodes. Rotates for narrow viewports. */
function Connector() {
  return (
    <div className="relative flex shrink-0 items-center justify-center self-center" aria-hidden>
      <span className="h-4 w-px bg-border sm:hidden" />
      <span className="hidden h-px w-6 bg-border sm:block" />
    </div>
  );
}

/**
 * Interactive request path. The old hero parked this in a static side card;
 * here it spans the full width and reacts to the visitor - pick any stage to
 * read what it does, with a keyboard-reachable, mobile-first layout.
 */
function ArchitectureExplorer() {
  const { t } = useI18n();
  const [active, setActive] = useState(0);
  const node = PIPELINE[active];

  return (
    <div className="rounded-lg border border-border bg-surface p-4 shadow-card sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t('explorer.kicker')}</p>
        <span className="text-[11px] text-muted">{t('explorer.hint')}</span>
      </div>

      <div
        role="group"
        aria-label={t('explorer.groupLabel')}
        className="flex flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-0"
      >
        {PIPELINE.map((stage, i) => {
          const isActive = active === i;
          return (
            <Fragment key={stage.label}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-pressed={isActive}
                className={cn(
                  'flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left transition duration-fast focus-ring sm:flex-1 sm:flex-col sm:gap-1 sm:text-center',
                  isActive
                    ? 'border-brand bg-brand/10'
                    : 'border-border bg-surface hover:border-brand/40 hover:bg-surface-2',
                )}
              >
                <stage.icon
                  className={cn('h-4 w-4 shrink-0', isActive ? 'text-brand' : 'text-muted')}
                  aria-hidden
                />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold leading-tight text-fg">{stage.label}</span>
                  <span className="block text-[10px] leading-tight text-muted">{stage.sub}</span>
                </span>
              </button>
              {i < PIPELINE.length - 1 && <Connector />}
            </Fragment>
          );
        })}
      </div>

      <div className="mt-4 rounded-md border border-border bg-surface-2 p-4" aria-live="polite">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{t(node.tierKey)}</Badge>
          <span className="text-sm font-medium text-fg">{node.service}</span>
        </div>
        <p className="mt-2 text-sm text-muted">{t(node.blurbKey)}</p>
      </div>

      <p className="mt-3 text-xs text-muted">{t('explorer.footnote')}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                        */
/* -------------------------------------------------------------------------- */

export default function LandingPage() {
  const { status, user } = useAuth();
  const { t } = useI18n();
  const signedIn = status === 'authenticated' && Boolean(user);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('#architecture');
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);

  // Accurate browser-tab title for the public landing page.
  useEffect(() => {
    document.title = t('doc.landing');
  }, [t]);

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
        {t('common.skipToContent')}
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

          <nav className="ml-8 hidden items-center gap-6 text-sm text-muted lg:flex" aria-label={t('nav.landingLabel')}>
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
                {t(item.labelKey)}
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
              {t('nav.manual')}
            </Link>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            <LanguageSwitcher />
            {signedIn ? (
              <>
                <Link
                  to="/"
                  className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-brand px-3.5 text-sm font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring sm:inline-flex"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden />
                  {t('header.openConsole')}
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
                  {t('header.signIn')}
                </Link>
                <Link
                  to="/signup"
                  className="hidden h-9 items-center whitespace-nowrap rounded-md bg-brand px-3.5 text-sm font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring sm:inline-flex"
                >
                  {t('header.getStarted')}
                </Link>
              </>
            )}
            <Tooltip content={menuOpen ? t('header.closeMenuTooltip') : t('header.openMenuTooltip')}>
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-controls="landing-menu"
                aria-label={menuOpen ? t('header.closeMenu') : t('header.openMenu')}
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
              aria-label={t('header.closeMenu')}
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
                <nav className="grid gap-1" aria-label={t('nav.mobileLabel')}>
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
                        <span className="block text-sm font-medium text-fg">{t(item.labelKey)}</span>
                        <span className="block text-xs text-muted">{t(item.descKey)}</span>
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
                      <span className="block text-sm font-medium text-fg">{t('nav.manual')}</span>
                      <span className="block text-xs text-muted">{t('nav.manualDesc')}</span>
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
                        {t('header.account')}
                      </Link>
                      <Link
                        to="/"
                        onClick={() => setMenuOpen(false)}
                        className="tap-target flex items-center justify-center gap-1.5 rounded-md bg-brand px-3 py-2.5 text-sm font-medium text-brand-fg transition hover:brightness-110 focus-ring"
                      >
                        <LayoutDashboard className="h-4 w-4" aria-hidden />
                        {t('header.openConsole')}
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setMenuOpen(false)}
                        className="tap-target flex items-center justify-center rounded-md border border-border px-3 py-2.5 text-sm font-medium text-fg transition hover:bg-surface-2 focus-ring"
                      >
                        {t('header.signIn')}
                      </Link>
                      <Link
                        to="/signup"
                        onClick={() => setMenuOpen(false)}
                        className="tap-target flex items-center justify-center rounded-md bg-brand px-3 py-2.5 text-sm font-medium text-brand-fg transition hover:brightness-110 focus-ring"
                      >
                        {t('header.getStarted')}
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
            className="flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center py-16"
          >
            <Reveal className="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
              <Badge tone="neutral">{t('hero.badge')}</Badge>
              <h1 className="mt-6 text-fluid-display font-semibold text-fg">{t('hero.title')}</h1>
              <p className="mt-5 max-w-2xl text-fluid-body text-muted">{t('hero.subtitle')}</p>
              {signedIn && user ? (
                <>
                  <div className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-3.5 text-sm shadow-card">
                    <Avatar name={user.fullName} email={user.email} src={user.avatarUrl} size={26} />
                    <span className="text-muted">
                      {t('hero.signedInAs')}{' '}
                      <span className="font-medium text-fg">{user.fullName ?? user.email}</span>
                    </span>
                  </div>
                  <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                    <Link
                      to="/"
                      className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md bg-brand px-6 text-base font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring"
                    >
                      {t('hero.openConsole')} <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                    <Link
                      to="/connect-aws"
                      className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md border border-border px-6 text-base font-medium text-fg transition duration-base hover:bg-surface-2 focus-ring"
                    >
                      <PlugZap className="h-4 w-4" aria-hidden /> {t('hero.connectAws')}
                    </Link>
                  </div>
                </>
              ) : (
                <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <Link
                    to="/signup"
                    className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md bg-brand px-6 text-base font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring"
                  >
                    {t('hero.createAccount')} <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md border border-border px-6 text-base font-medium text-fg transition duration-base hover:bg-surface-2 focus-ring"
                  >
                    {t('hero.signInConsole')}
                  </Link>
                </div>
              )}
              <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted">
                {[t('hero.trustNoCard'), t('hero.trustReadOnly'), t('hero.trustRevoke')].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-success" aria-hidden /> {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/manual"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand transition duration-base hover:underline focus-ring"
              >
                <BookMarked className="h-4 w-4" aria-hidden /> {t('hero.readManual')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </Reveal>
          </Container>
        </section>

        {/* The interactive stack sits in its own full-width section below the
            hero, so the hero above always renders in full and nothing is cut. */}
        <section className="border-b border-border" aria-label={t('explorer.kicker')}>
          <Container width="landing" className="py-12 lg:py-16">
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
        <section className="border-b border-border bg-surface-2 py-8" aria-label={t('services.kicker')}>
          <Container width="landing" className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            {t('services.kicker')}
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
              <Reveal key={m.labelKey} delay={i * 0.08}>
                <p className="text-2xl font-semibold text-fg sm:text-3xl">{m.valueKey ? t(m.valueKey) : m.valueText}</p>
                <p className="mt-1 text-sm text-muted">{t(m.labelKey)}</p>
              </Reveal>
            ))}
          </Container>
        </section>

        {/* -------------------------------------------------- Three-tier story */}
        <section id="features" className="scroll-mt-20 border-b border-border">
          <Container width="landing" className="py-16">
            <Reveal>
              <h2 className="text-fluid-h2 font-semibold text-fg">{t('tiers.heading')}</h2>
              <p className="mt-2 max-w-2xl text-muted">{t('tiers.subtitle')}</p>
            </Reveal>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {TIERS.map((tier, i) => (
                <Reveal key={tier.titleKey} delay={i * 0.08}>
                  <Card className="h-full p-5">
                    <span className="grid h-10 w-10 place-items-center rounded-md bg-brand/10 text-brand">
                      <tier.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">{t(tier.tierKey)}</p>
                    <h3 className="mt-1 text-base font-semibold text-fg">{t(tier.titleKey)}</h3>
                    <p className="mt-1.5 text-sm text-muted">{t(tier.bodyKey)}</p>
                  </Card>
                </Reveal>
              ))}
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((f, i) => (
                <Reveal key={f.titleKey} delay={(i % 3) * 0.08}>
                  <div className="flex h-full gap-3 rounded-lg border border-border bg-surface p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-brand">
                      <f.icon className="h-4.5 w-4.5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-fg">{t(f.titleKey)}</h3>
                      <p className="mt-1 text-sm text-muted">{t(f.bodyKey)}</p>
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
                <h2 className="text-fluid-h2 font-semibold text-fg">{t('how.heading')}</h2>
              </div>
              <p className="mt-2 max-w-2xl text-muted">{t('how.subtitle')}</p>
            </Reveal>

            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.n} className="h-full">
                  <Reveal delay={i * 0.07} className="h-full rounded-lg border border-border bg-surface p-5">
                    <span className="font-mono text-sm font-semibold text-brand">{s.n}</span>
                    <h3 className="mt-3 text-sm font-semibold text-fg">{t(s.titleKey)}</h3>
                    <p className="mt-1 text-sm text-muted">{t(s.bodyKey)}</p>
                  </Reveal>
                </li>
              ))}
            </ol>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {TRUST.map((r) => (
                <div key={r.labelKey} className="flex items-center gap-3 text-sm text-muted">
                  <r.icon className="h-4 w-4 shrink-0 text-brand" aria-hidden />
                  {t(r.labelKey)}
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* --------------------------------------------------------- Security */}
        <section id="security" className="scroll-mt-20 border-b border-border">
          <Container width="landing" className="grid gap-10 py-16 lg:grid-cols-2 lg:items-center">
            <Reveal className="min-w-0">
              <Badge tone="neutral">{t('security.badge')}</Badge>
              <h2 className="mt-4 text-fluid-h2 font-semibold text-fg">{t('security.heading')}</h2>
              <p className="mt-2 text-muted">{t('security.subtitle')}</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {SECURITY.map((s) => (
                  <div key={s.titleKey} className="flex gap-3">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand/10 text-brand">
                      <s.icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-fg">{t(s.titleKey)}</h3>
                      <p className="mt-0.5 text-sm text-muted">{t(s.bodyKey)}</p>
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
                <p className="border-t border-border px-4 py-2 text-[11px] text-muted">{t('security.policyNote')}</p>
              </Card>
            </Reveal>
          </Container>
        </section>

        {/* -------------------------------------------------------------- FAQ */}
        <section id="faq" className="scroll-mt-20 border-b border-border bg-surface-2">
          <Container width="prose" className="py-16">
            <Reveal>
              <h2 className="text-fluid-h2 font-semibold text-fg">{t('faq.heading')}</h2>
            </Reveal>
            <div className="mt-8 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
              {FAQ.map((item, i) => (
                <Reveal key={item.qKey} delay={i * 0.05}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 text-sm font-medium text-fg transition duration-base hover:bg-surface-2 focus-ring [&::-webkit-details-marker]:hidden">
                      {t(item.qKey)}
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border text-muted transition duration-base group-open:rotate-45">
                        <span className="text-base leading-none">+</span>
                      </span>
                    </summary>
                    <p className="px-4 pb-4 text-sm text-muted">{t(item.aKey)}</p>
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
              <h2 className="text-fluid-h2 font-semibold text-fg">{t('cta.heading')}</h2>
              <p className="mx-auto mt-2 max-w-xl text-muted">{t('cta.subtitle')}</p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/signup"
                  className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md bg-brand px-6 text-base font-medium text-brand-fg transition duration-base hover:brightness-110 focus-ring"
                >
                  {t('cta.createAccount')} <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md border border-border px-6 text-base font-medium text-fg transition duration-base hover:bg-surface-2 focus-ring"
                >
                  {t('cta.github')}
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
                <span className="text-sm font-semibold">{t('footer.brand')}</span>
              </div>
              <p className="max-w-xs text-xs text-muted">{t('footer.tagline')}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t('footer.product')}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="text-muted transition hover:text-fg focus-ring">
                      {t(item.labelKey)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t('footer.account')}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {signedIn ? (
                  <>
                    <li>
                      <Link to="/" className="text-muted transition hover:text-fg focus-ring">
                        {t('footer.openConsole')}
                      </Link>
                    </li>
                    <li>
                      <Link to="/settings" className="text-muted transition hover:text-fg focus-ring">
                        {t('footer.accountSettings')}
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className="text-muted transition hover:text-fg focus-ring">
                        {t('footer.signIn')}
                      </Link>
                    </li>
                    <li>
                      <Link to="/signup" className="text-muted transition hover:text-fg focus-ring">
                        {t('footer.createAccount')}
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <Link to="/forgot-password" className="text-muted transition hover:text-fg focus-ring">
                    {t('footer.resetPassword')}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t('footer.resources')}</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a href={REPO_URL} target="_blank" rel="noreferrer" className="text-muted transition hover:text-fg focus-ring">
                    {t('footer.github')}
                  </a>
                </li>
                <li>
                  <a href="#how" className="text-muted transition hover:text-fg focus-ring">
                    {t('footer.awsSetup')}
                  </a>
                </li>
                <li>
                  <Link to="/manual" className="text-muted transition hover:text-fg focus-ring">
                    {t('footer.manual')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <p className="mt-8 border-t border-border pt-6 text-xs text-muted">{t('footer.legal')}</p>
        </Container>
      </footer>
    </div>
  );
}
