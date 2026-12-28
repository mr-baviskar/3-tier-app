import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { ACCOUNT_ITEMS, BOTTOM_NAV_ITEMS, NAV_ITEMS, OPS_ITEMS, type NavItem } from '@/lib/nav';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';

const DOCS_ITEMS = NAV_ITEMS.filter((i) => i.path === '/docs' || i.path === '/manual');

/** Hide the bottom bar while the on-screen keyboard is open. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => setOpen(window.innerHeight - vv.height > 140);
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);
  return open;
}

function SheetLink({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  const { t } = useI18n();
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'tap-target flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition duration-fast focus-ring',
          isActive ? 'bg-brand/10 text-brand' : 'text-fg hover:bg-surface-2',
        )
      }
    >
      <item.icon className="h-4 w-4 shrink-0 text-muted" />
      <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
      <span className="hidden truncate text-xs text-muted xs:inline">{t(item.descKey)}</span>
    </NavLink>
  );
}

/**
 * Phones: exactly 5 slots - four primary destinations plus a "More" sheet.
 * 64px tall, 44px+ targets, accent indicator on the active item, safe-area
 * padding, aria-current="page", and hidden while the keyboard is open.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const keyboardOpen = useKeyboardOpen();
  const { t } = useI18n();
  const close = () => setOpen(false);

  return (
    <>
      <nav
        hidden={keyboardOpen}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label={t('mobile.primaryAria')}
      >
        <div className="mx-auto grid h-16 max-w-[560px] grid-cols-5 items-stretch">
          {BOTTOM_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              aria-current={undefined}
              className={({ isActive }) =>
                cn(
                  'relative flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition duration-fast focus-ring',
                  isActive ? 'text-brand' : 'text-muted hover:text-fg',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden
                    className={cn(
                      'absolute top-0 h-0.5 w-6 rounded-full transition-opacity duration-ui',
                      isActive ? 'bg-brand opacity-100' : 'opacity-0',
                    )}
                  />
                  <item.icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.8} aria-hidden />
                  <span className="w-full truncate text-center leading-none">{t(item.shortKey)}</span>
                  {isActive && <span className="sr-only">{t('mobile.currentPage')}</span>}
                </>
              )}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="relative flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium text-muted transition duration-fast hover:text-fg focus-ring"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden />
            <span className="w-full truncate text-center leading-none">{t('mobile.more')}</span>
          </button>
        </div>
      </nav>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent side="bottom" aria-describedby={undefined}>
          <DrawerHeader>
            <DrawerTitle className="text-base font-semibold">{t('mobile.more')}</DrawerTitle>
          </DrawerHeader>
          <div className="max-h-[70dvh] overflow-y-auto p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
            <div className="space-y-1">
              {DOCS_ITEMS.map((item) => (
                <SheetLink key={item.path} item={item} onNavigate={close} />
              ))}
            </div>
            <p className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-muted">
              {t('csec.operations')}
            </p>
            <div className="space-y-1">
              {OPS_ITEMS.map((item) => (
                <SheetLink key={item.path} item={item} onNavigate={close} />
              ))}
            </div>
            <p className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-muted">
              {t('csec.account')}
            </p>
            <div className="space-y-1">
              {ACCOUNT_ITEMS.map((item) => (
                <SheetLink key={item.path} item={item} onNavigate={close} />
              ))}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
