import { Search } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from '@/lib/i18n';
import { Container } from '@/components/common/Container';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { NotificationCenter } from './NotificationCenter';
import { AccountMenu } from './AccountMenu';
import { BrandMark } from './Sidebar';

/**
 * Sticky 56px app header. On phones it shows the logo mark + short product
 * name; theme, connection status and shortcuts live inside the avatar menu so
 * the row never overflows. Everything sits inside the shared <Container> so no
 * control ever touches the screen edge.
 */
export function Topbar() {
  const setCommandOpen = useAppStore((s) => s.setCommandOpen);
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <Container width="full" className="flex h-14 items-center gap-2">
        <div className="flex min-w-0 items-center md:hidden">
          <BrandMark />
        </div>

        <Tooltip content={t('topbar.paletteTooltip')}>
          <button
            onClick={() => setCommandOpen(true)}
            className="ml-auto hidden h-9 w-full max-w-xs items-center gap-2 rounded-md border border-border bg-surface-2 px-3 text-sm text-muted transition duration-base hover:border-brand/40 hover:text-fg focus-ring md:flex"
            aria-label={t('topbar.paletteAria')}
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{t('topbar.searchPlaceholder')}</span>
            <kbd className="ml-auto shrink-0 rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </button>
        </Tooltip>

        <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
          <Tooltip content={t('topbar.openPalette')}>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label={t('topbar.searchAria')}
              onClick={() => setCommandOpen(true)}
            >
              <Search className="h-5 w-5" />
            </Button>
          </Tooltip>
          <LanguageSwitcher />
          <NotificationCenter />
          <AccountMenu />
        </div>
      </Container>
    </header>
  );
}
