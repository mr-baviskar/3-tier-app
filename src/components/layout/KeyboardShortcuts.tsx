import { useAppStore } from '@/store/useAppStore';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: '⌘ / Ctrl + K', label: 'Open command palette' },
  { keys: '⌘ / Ctrl + B', label: 'Toggle sidebar' },
  { keys: '?', label: 'Show this shortcuts panel' },
  { keys: 'g then c', label: 'Go to Console' },
  { keys: 'g then t', label: 'Go to Topology' },
  { keys: 'g then m', label: 'Go to Modules' },
  { keys: 'g then e', label: 'Go to Environments' },
  { keys: 'g then s', label: 'Go to Source' },
  { keys: 'g then d', label: 'Go to Docs' },
  { keys: 'g then u', label: 'Go to User Manual' },
  { keys: 'g then x', label: 'Go to Cost Explorer' },
  { keys: 'g then l', label: 'Go to Logs' },
  { keys: '⌘ / Ctrl + Enter', label: 'Send request (API sandbox)' },
  { keys: 'Esc', label: 'Close dialogs' },
];

export function KeyboardShortcuts() {
  const open = useAppStore((s) => s.shortcutsOpen);
  const setOpen = useAppStore((s) => s.setShortcutsOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogTitle className="text-lg font-semibold">Keyboard shortcuts</DialogTitle>
        <ul className="mt-4 space-y-1.5">
          {SHORTCUTS.map((s) => (
            <li key={s.keys} className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-surface-2">
              <span className="text-muted">{s.label}</span>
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
