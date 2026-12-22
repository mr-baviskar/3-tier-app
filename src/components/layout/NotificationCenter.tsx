import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { relativeTime } from '@/lib/utils';
import type { InfraEvent } from '@/lib/api';

const severityTone = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  critical: 'danger',
} as const;

/** Bell dropdown listing real alarm / deploy / scaling events from the store.
 *  The panel is deliberately NOT animated on open: an animated
 *  (layer-promoted) panel can be painted semi-transparently by
 *  GPU-compositing Chromium, letting the page behind it bleed through.
 *  See the popper guard in src/index.css. */
export function NotificationCenter() {
  const notifications = useAppStore((s) => s.notifications);
  const clear = useAppStore((s) => s.clearNotifications);

  return (
    <DropdownMenu.Root>
      <Tooltip
        content={
          notifications.length > 0
            ? `Notifications — ${notifications.length} recent alarm, deploy and scaling ${
                notifications.length === 1 ? 'event' : 'events'
              }`
            : 'Notifications — no new events'
        }
      >
        <DropdownMenu.Trigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Notifications (${notifications.length})`} className="relative">
            <Bell className="h-4 w-4" />
            {notifications.length > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
                {notifications.length > 9 ? '9+' : notifications.length}
              </span>
            )}
          </Button>
        </DropdownMenu.Trigger>
      </Tooltip>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-80 rounded-lg border border-border bg-surface p-2 shadow-pop"
        >
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="text-sm font-semibold">Notifications</span>
            {notifications.length > 0 && (
              <button
                onClick={clear}
                className="text-xs text-muted hover:text-fg focus-ring rounded px-1"
              >
                Clear all
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-auto">
            {notifications.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm text-muted">
                No alerts yet. Events from your connected resources will appear here.
              </p>
            ) : (
              notifications.map((n) => <NotificationRow key={n.id} event={n} />)
            )}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function NotificationRow({ event }: { event: InfraEvent }) {
  return (
    <div className="flex items-start gap-2 rounded-md px-2 py-2 hover:bg-surface-2">
      <Badge tone={severityTone[event.severity] ?? 'neutral'} className="mt-0.5 shrink-0 capitalize">
        {event.severity}
      </Badge>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-fg">{event.title}</p>
        {event.detail && <p className="truncate text-xs text-muted">{event.detail}</p>}
        <p className="mt-0.5 text-[11px] text-muted">{relativeTime(event.at)}</p>
      </div>
    </div>
  );
}
