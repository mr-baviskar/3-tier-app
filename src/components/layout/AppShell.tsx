import { useEffect, useRef, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { Container } from '@/components/common/Container';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileNav } from './MobileNav';
import { CommandPalette } from './CommandPalette';
import { KeyboardShortcuts } from './KeyboardShortcuts';
import { OnboardingTour } from './OnboardingTour';
import { ACCOUNT_ITEMS, ALL_NAV_ITEMS, OPS_ITEMS } from '@/lib/nav';
import { useI18n, type TranslationKey } from '@/lib/i18n';

const GOTO: Record<string, string> = { c: '/', t: '/topology', m: '/modules', e: '/environments', s: '/source', d: '/docs', l: '/logs', x: '/costs', u: '/manual', p: '/permissions' };

/**
 * Accurate browser-tab titles per console route. Centralised here so every
 * page inside the shell sets the tab title - this is what stops the tab from
 * being left on "Sign in" after authentication. Exact paths win; otherwise the
 * matching nav item's label is used.
 */
const TITLE_KEY_BY_PATH: Record<string, TranslationKey> = {
  '/': 'cnav.console.label',
  '/topology': 'cnav.topology.label',
  '/modules': 'cnav.modules.label',
  '/environments': 'cnav.environments.label',
  '/source': 'title.source',
  '/costs': 'cnav.costs.label',
  '/security': 'cnav.security.label',
  '/logs': 'cnav.logs.label',
  '/deployments': 'cnav.deployments.label',
  '/docs': 'cnav.docs.label',
  '/docs/aws': 'title.docsAws',
  '/permissions': 'cnav.permissions.label',
  '/manual': 'cnav.manual.label',
  '/dashboard': 'cnav.dashboard.label',
  '/connect-aws': 'cnav.connections.label',
  '/settings': 'cnav.settings.label',
};

function isTyping(el: EventTarget | null) {
  const node = el as HTMLElement | null;
  return !!node && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA' || node.isContentEditable);
}

export function AppShell({ children }: { children?: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const setCommandOpen = useAppStore((s) => s.setCommandOpen);
  const setShortcutsOpen = useAppStore((s) => s.setShortcutsOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const waitG = useRef(false);
  const { t } = useI18n();

  // Scroll to top on route change (no layout shift).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  // Keep the browser-tab title in sync with the active console route.
  useEffect(() => {
    const key =
      TITLE_KEY_BY_PATH[location.pathname] ??
      ALL_NAV_ITEMS.find((n) => n.path === location.pathname)?.labelKey ??
      'cnav.console.label';
    document.title = `${t(key)} · Three-Tier Console`;
  }, [location.pathname, t]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // Command palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      if (isTyping(e.target)) return;
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (e.key === 'g') {
        waitG.current = true;
        setTimeout(() => (waitG.current = false), 900);
        return;
      }
      if (waitG.current && GOTO[e.key.toLowerCase()]) {
        navigate(GOTO[e.key.toLowerCase()]);
        waitG.current = false;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, setCommandOpen, setShortcutsOpen, toggleSidebar]);

  const current = ALL_NAV_ITEMS.find((n) => (n.path === '/' ? location.pathname === '/' : location.pathname.startsWith(n.path)));
  const section = !current
    ? t('csec.console')
    : ACCOUNT_ITEMS.some((n) => n.path === current.path)
      ? t('csec.account')
      : OPS_ITEMS.some((n) => n.path === current.path)
        ? t('csec.operations')
        : t('csec.console');

  return (
    <div className="flex min-h-dvh bg-bg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-fg"
      >
        {t('shell.skipToContent')}
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main-content" className="flex-1 pb-10 pt-6">
          <Container width="content">
            <nav aria-label={t('shell.breadcrumbAria')} className="mb-5 hidden items-center gap-2 text-xs text-muted md:flex">
              <span className="text-fg">{section}</span>
              {current && (
                <>
                  <span aria-hidden>/</span>
                  <span className="text-fg">{t(current.labelKey)}</span>
                </>
              )}
            </nav>
            <Outlet />
            {children}
          </Container>
        </main>
        <footer className="border-t border-border pb-[calc(4rem+env(safe-area-inset-bottom)+1.5rem)] pt-6 md:pb-6">
          <Container width="content" className="text-center text-xs text-muted">
            {t('shell.footer')}
          </Container>
        </footer>
      </div>
      <MobileNav />
      <CommandPalette />
      <KeyboardShortcuts />
      <OnboardingTour />
    </div>
  );
}
