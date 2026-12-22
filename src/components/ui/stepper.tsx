import type { ReactNode } from 'react';
import { Check, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StepStatus = 'success' | 'running' | 'failed' | 'queued' | 'skipped';

export interface Step {
  id: string;
  label: string;
  description?: string;
  status: StepStatus;
  meta?: ReactNode;
}

const markerTone: Record<StepStatus, string> = {
  success: 'bg-success text-white border-success',
  running: 'bg-brand/15 text-brand border-brand',
  failed: 'bg-danger text-white border-danger',
  queued: 'bg-surface-2 text-muted border-border',
  skipped: 'bg-surface-2 text-muted border-border',
};

function MarkerIcon({ status }: { status: StepStatus }) {
  if (status === 'success') return <Check className="h-3.5 w-3.5" aria-hidden />;
  if (status === 'failed') return <X className="h-3.5 w-3.5" aria-hidden />;
  if (status === 'running') return <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />;
  return null;
}

const statusLabel: Record<StepStatus, string> = {
  success: 'completed',
  running: 'running',
  failed: 'failed',
  queued: 'queued',
  skipped: 'skipped',
};

/**
 * Ordered progress stepper. Horizontal on `sm+`, stacked vertically on phones.
 * The current/active step is marked with `aria-current="step"` so assistive
 * tech announces position, and each step reports its status in text (never by
 * colour alone).
 */
export function Stepper({
  steps,
  orientation = 'auto',
  className,
}: {
  steps: Step[];
  orientation?: 'auto' | 'horizontal' | 'vertical';
  className?: string;
}) {
  const horizontal = orientation === 'horizontal';
  return (
    <ol
      className={cn(
        'flex gap-3',
        horizontal ? 'flex-row items-start' : 'flex-col sm:flex-row sm:items-start',
        className,
      )}
      aria-label="Progress"
    >
      {steps.map((step, i) => {
        const isCurrent = step.status === 'running';
        const isLast = i === steps.length - 1;
        return (
          <li key={step.id} className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex flex-1 flex-col items-start gap-2">
              <div className="flex w-full items-center gap-2">
                <span
                  className={cn(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold',
                    markerTone[step.status],
                  )}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <MarkerIcon status={step.status} />
                  {(step.status === 'queued' || step.status === 'skipped') && <span aria-hidden>{i + 1}</span>}
                </span>
                {/* Connector between steps (hidden after the last step). */}
                {!isLast && (
                  <span
                    aria-hidden
                    className={cn(
                      'hidden h-px flex-1 bg-border sm:block',
                      step.status === 'success' && 'bg-success/50',
                    )}
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-fg">{step.label}</p>
                <p className="text-xs text-muted">
                  <span className="sr-only">Status: </span>
                  {step.description ?? statusLabel[step.status]}
                </p>
                {step.meta && <div className="mt-1 text-xs text-muted">{step.meta}</div>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
