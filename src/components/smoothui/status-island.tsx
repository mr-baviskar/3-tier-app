import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, ChevronDown, CircleCheck, Info, Loader2, type LucideIcon } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { spring } from './lib/animation';

export type IslandTone = 'healthy' | 'warning' | 'critical' | 'info' | 'busy';

const TONES: Record<IslandTone, { icon: LucideIcon; text: string; ring: string; label: string }> = {
  healthy: { icon: CircleCheck, text: 'text-success', ring: 'border-success/30', label: 'Healthy' },
  warning: { icon: AlertTriangle, text: 'text-warning', ring: 'border-warning/30', label: 'Warning' },
  critical: { icon: AlertTriangle, text: 'text-danger', ring: 'border-danger/40', label: 'Critical' },
  info: { icon: Info, text: 'text-info', ring: 'border-info/30', label: 'Info' },
  busy: { icon: Loader2, text: 'text-brand', ring: 'border-brand/30', label: 'In progress' },
};

/**
 * Vendored & adapted from SmoothUI "Dynamic Island"
 * (https://smoothui.dev/docs/components/dynamic-island). The upstream component
 * is a multi-file media player; this is the same layout-morph surface reduced
 * to a status/notification pill for deployments, incidents and scaling events.
 * Collapses to a compact pill, expands to reveal detail; `aria-expanded` +
 * a labelled region keep it accessible, and motion is disabled under
 * `prefers-reduced-motion`.
 */
export function StatusIsland({
  tone = 'info',
  title,
  summary,
  children,
  defaultExpanded = false,
  className,
}: {
  tone?: IslandTone;
  title: string;
  summary?: string;
  children?: ReactNode;
  defaultExpanded?: boolean;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const reduce = useReducedMotion();
  const uid = useId();
  const { icon: Icon, text, ring, label } = TONES[tone];
  const transition = reduce ? { duration: 0 } : spring;

  return (
    <motion.div
      layout={!reduce}
      transition={transition}
      className={cn('inline-flex max-w-full flex-col overflow-hidden rounded-2xl border bg-surface shadow-pop', ring, className)}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls={uid}
        className="flex items-center gap-2.5 px-3.5 py-2.5 text-left focus-ring"
      >
        <Icon className={cn('h-4 w-4 shrink-0', text, tone === 'busy' && 'animate-spin')} aria-hidden />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-fg">{title}</span>
          {summary && !expanded && <span className="block truncate text-xs text-muted">{summary}</span>}
        </span>
        <span className="sr-only">{label}</span>
        <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-fast', expanded && 'rotate-180')} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {expanded && children && (
          <motion.div
            id={uid}
            key="body"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={transition}
            className="overflow-hidden"
          >
            <div className="border-t border-border px-3.5 py-3 text-sm text-muted">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
