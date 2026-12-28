import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip } from '@/components/ui/tooltip';
import { Sparkline } from '@/components/charts/Sparkline';
import { CHART_COLORS } from '@/components/charts/palette';
import { useI18n } from '@/lib/i18n';

const toneColor: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: CHART_COLORS.muted,
  success: CHART_COLORS.success,
  warning: CHART_COLORS.warning,
  danger: CHART_COLORS.danger,
  brand: CHART_COLORS.brand,
};

export interface StatCardProps {
  label: string;
  /** Pass an `AnimatedNumber` node to get a Spring count-up. */
  value: ReactNode;
  unit?: string;
  icon?: ReactNode;
  /** Percentage change vs the previous period; renders a trend arrow. */
  delta?: number;
  /** When true, a falling value is good (e.g. error rate, latency). */
  invertDelta?: boolean;
  /** Sparkline data appended below the value. */
  sparkline?: number[];
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'brand';
  loading?: boolean;
  hint?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  unit,
  icon,
  delta,
  invertDelta = false,
  sparkline,
  tone = 'neutral',
  loading,
  hint,
  className,
}: StatCardProps) {
  const { t } = useI18n();
  const toneClass = {
    neutral: 'text-fg',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
    brand: 'text-brand',
  }[tone];

  if (loading) {
    return (
      <Card className={cn('p-4', className)}>
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-3 h-7 w-24" />
        <Skeleton className="mt-3 h-8 w-full" />
      </Card>
    );
  }

  const deltaGood = delta === undefined ? undefined : invertDelta ? delta <= 0 : delta >= 0;
  const DeltaIcon = delta === undefined ? Minus : delta >= 0 ? ArrowUpRight : ArrowDownRight;

  return (
    <Card className={cn('p-4 transition duration-base hover:shadow-pop', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted">{label}</span>
        {icon && <span className="text-muted" aria-hidden>{icon}</span>}
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className={cn('text-2xl font-semibold tabular-nums', toneClass)}>{value}</span>
        {unit && <span className="text-xs text-muted">{unit}</span>}
      </div>
      {(delta !== undefined || hint) && (
        <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
          {delta !== undefined && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-medium',
                deltaGood === undefined ? 'text-muted' : deltaGood ? 'text-success' : 'text-danger',
              )}
            >
              <DeltaIcon className="h-3 w-3" aria-hidden />
              <span className="sr-only">{t(delta >= 0 ? 'state.increaseBy' : 'state.decreaseBy')} </span>
              {Math.abs(delta).toFixed(1)}%
            </span>
          )}
          {hint && (
            <Tooltip content={hint}>
              <span className="truncate">{hint}</span>
            </Tooltip>
          )}
        </div>
      )}
      {sparkline && sparkline.length > 1 && (
        <div className="mt-3">
          <Sparkline data={sparkline} color={toneColor[tone]} label={t('stat.trend', { label })} className="h-8" />
        </div>
      )}
    </Card>
  );
}
