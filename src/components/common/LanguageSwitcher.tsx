import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, Languages } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

/**
 * Language picker for the public chrome. Shows the active language's own name,
 * and switching persists the choice (see `storeLanguage`) so the next visit -
 * and the auto-detection chain - honours it. Matches the theme selector pattern
 * used in the account menu.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { language, languages, setLanguage, t } = useI18n();
  const current = languages.find((l) => l.code === language) ?? languages[0];

  return (
    <DropdownMenu.Root>
      <Tooltip content={`${t('common.changeLanguage')} - ${current.english}`}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label={`${t('common.changeLanguage')}: ${current.english}`}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted transition duration-base hover:bg-surface-2 hover:text-fg focus-ring',
              className,
            )}
          >
            <Languages className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{current.label}</span>
          </button>
        </DropdownMenu.Trigger>
      </Tooltip>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-44 rounded-lg border border-border bg-surface p-1 shadow-pop"
        >
          <DropdownMenu.Label className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            {t('common.language')}
          </DropdownMenu.Label>
          {languages.map((l) => (
            <DropdownMenu.Item
              key={l.code}
              onSelect={() => setLanguage(l.code)}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm outline-none transition-colors focus:bg-surface-2',
                l.code === language ? 'text-fg' : 'text-muted',
              )}
            >
              <span className="whitespace-nowrap">
                {l.label}
                <span className="ml-2 text-xs text-muted">{l.english}</span>
              </span>
              {l.code === language && <Check className="h-4 w-4 shrink-0 text-brand" aria-hidden />}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
