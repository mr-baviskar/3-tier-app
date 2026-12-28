import { useAppStore } from '@/store/useAppStore';
import { useI18n, type TranslationKey } from '@/lib/i18n';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const SHORTCUTS: { keys: string; labelKey: TranslationKey }[] = [
  { keys: '⌘ / Ctrl + K', labelKey: 'shortcuts.cmdPalette' },
  { keys: '⌘ / Ctrl + B', labelKey: 'shortcuts.toggleSidebar' },
  { keys: '?', labelKey: 'shortcuts.showPanel' },
  { keys: 'g then c', labelKey: 'shortcuts.goConsole' },
  { keys: 'g then t', labelKey: 'shortcuts.goTopology' },
  { keys: 'g then m', labelKey: 'shortcuts.goModules' },
  { keys: 'g then e', labelKey: 'shortcuts.goEnvironments' },
  { keys: 'g then s', labelKey: 'shortcuts.goSource' },
  { keys: 'g then d', labelKey: 'shortcuts.goDocs' },
  { keys: 'g then u', labelKey: 'shortcuts.goManual' },
  { keys: 'g then x', labelKey: 'shortcuts.goCosts' },
  { keys: 'g then l', labelKey: 'shortcuts.goLogs' },
  { keys: '⌘ / Ctrl + Enter', labelKey: 'shortcuts.sendRequest' },
  { keys: 'Esc', labelKey: 'shortcuts.closeDialogs' },
];

export function KeyboardShortcuts() {
  const open = useAppStore((s) => s.shortcutsOpen);
  const setOpen = useAppStore((s) => s.setShortcutsOpen);
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogTitle className="text-lg font-semibold">{t('shortcuts.title')}</DialogTitle>
        <ul className="mt-4 space-y-1.5">
          {SHORTCUTS.map((s) => (
            <li key={s.keys} className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-surface-2">
              <span className="text-muted">{t(s.labelKey)}</span>
              <kbd className="rounded border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-fg">
                {s.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
