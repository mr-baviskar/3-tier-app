import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Keyboard, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { Avatar } from '@/components/common/Avatar';
import { ConnectionStatus } from './ConnectionStatus';
import { ACCOUNT_ITEMS } from '@/lib/nav';
import { useAuth } from '@/lib/auth';
import { useI18n, type TranslationKey } from '@/lib/i18n';
import { useAppStore, type Theme } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

const THEME_OPTIONS: { value: Theme; labelKey: TranslationKey; icon: typeof Sun }[] = [
  { value: 'light', labelKey: 'account.themeLight', icon: Sun },
  { value: 'dark', labelKey: 'account.themeDark', icon: Moon },
  { value: 'system', labelKey: 'account.themeSystem', icon: Monitor },
];

/**
 * Account menu. The trigger shows the signed-in user's identity right in the
 * top bar (visible on every console page) and opens a slide-over with account
 * links and appearance controls. Signing out always asks for confirmation.
 */
export function AccountMenu() {
  const { user, mode, signOut } = useAuth();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const setShortcutsOpen = useAppStore((s) => s.setShortcutsOpen);
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { t } = useI18n();

  if (!user) {
    return (
      <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
        {t('account.signIn')}
      </Button>
    );
  }

  /** Only ever reached from the confirmation dialog - signing out is destructive. */
  async function confirmSignOut() {
    setBusy(true);
    try {
      await signOut();
      toast.success(t('account.signedOut'));
      setOpen(false);
      setConfirmOpen(false);
      navigate('/welcome');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('account.signOutFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Drawer open={open} onOpenChange={setOpen}>
        <Tooltip content={t('account.openTooltip')}>
          <button
            onClick={() => setOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-md px-1.5 transition duration-base hover:bg-surface-2 focus-ring sm:pr-3"
            aria-label={t('account.openAria')}
          >
            <Avatar name={user.fullName} email={user.email} src={user.avatarUrl} size={30} />
            <span className="hidden min-w-0 max-w-[9rem] text-left leading-tight sm:block lg:max-w-[15rem]">
              <span className="block truncate text-sm font-medium text-fg">{user.fullName ?? user.email}</span>
              <span className="hidden truncate text-[11px] text-muted lg:block">{user.email}</span>
            </span>
          </button>
        </Tooltip>

        <DrawerContent side="right" aria-describedby="account-drawer-desc">
          <DrawerHeader>
            <DrawerTitle className="text-base">{t('account.title')}</DrawerTitle>
            <DrawerDescription id="account-drawer-desc">{user.fullName ?? t('account.signedIn')}</DrawerDescription>
          </DrawerHeader>

          <div className="flex items-center justify-between gap-3 border-b border-border p-5">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={user.fullName} email={user.email} src={user.avatarUrl} size={44} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-fg">{user.fullName ?? t('account.title')}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Badge tone={mode === 'demo' ? 'warning' : 'success'} dot>
                    {mode === 'demo' ? t('account.localSession') : 'Supabase'}
                  </Badge>
                  {!user.emailVerified && user.provider === 'email' && user.email && mode !== 'demo' && (
                    <Badge tone="info">{t('account.unverified')}</Badge>
                  )}
                </div>
              </div>
            </div>
            <ConnectionStatus />
          </div>

          <nav className="flex-1 space-y-1 p-3" aria-label={t('account.title')}>
            {ACCOUNT_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition duration-fast focus-ring',
                    isActive ? 'bg-brand/10 text-brand' : 'text-muted hover:bg-surface-2 hover:text-fg',
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>

          <div className="space-y-3 border-t border-border p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">{t('account.appearance')}</p>
            <div
              role="radiogroup"
              aria-label={t('account.theme')}
              className="grid grid-cols-3 gap-1 rounded-md border border-border bg-surface-2 p-1"
            >
              {THEME_OPTIONS.map((option) => {
                const selected = theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setTheme(option.value)}
                    className={cn(
                      'focus-ring inline-flex items-center justify-center gap-1.5 rounded-sm px-2 py-1.5 text-xs font-medium transition duration-fast',
                      selected ? 'bg-surface text-fg shadow-card' : 'text-muted hover:text-fg',
                    )}
                  >
                    <option.icon className="h-3.5 w-3.5" aria-hidden />
                    {t(option.labelKey)}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setShortcutsOpen(true);
              }}
              className="focus-ring flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-muted transition duration-fast hover:bg-surface-2 hover:text-fg"
            >
              <Keyboard className="h-4 w-4 shrink-0" />
              {t('account.shortcuts')}
            </button>
          </div>

          <div className="border-t border-border p-3">
            <Button
              variant="ghost"
              className="w-full justify-start text-danger hover:text-danger"
              onClick={() => {
                setOpen(false);
                setConfirmOpen(true);
              }}
              disabled={busy}
            >
              <LogOut className="h-4 w-4" />
              {t('account.signOut')}
            </Button>
          </div>
        </DrawerContent>
      </Drawer>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogTitle className="text-base font-semibold">{t('account.signOutTitle')}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted">{t('account.signOutBody')}</DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">{t('account.cancel')}</Button>
            </DialogClose>
            <Button variant="danger" onClick={confirmSignOut} disabled={busy}>
              <LogOut className="h-4 w-4" />
              {busy ? t('account.signingOut') : t('account.signOut')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
