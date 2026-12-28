import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip as UiTooltip } from '@/components/ui/tooltip';
import { cn, formatNumber, formatTime } from '@/lib/utils';
import { AXIS_TICK, GRID_STROKE, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from './palette';

/** A single point: a timestamp plus numeric/string fields read by `series`. */
export type MetricPoint = { t: string } & Record<string, string | number | null>;

export interface MetricSeriesDef {
  key: string;
  label: string;
  color: string;
}

export interface MetricChartProps {
  title: string;
  unit?: string;
  data: MetricPoint[];
  series: MetricSeriesDef[];
  type?: 'area' | 'line';
  height?: number;
  loading?: boolean;
  paused?: boolean;
}

/** Short HH:MM label for the x-axis - seconds would clutter every tick. */
function shortTime(iso: string) {
  const d = new Date(iso);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Time-series chart with real x/y axes, a toggleable legend, a min/max/current
 * read-out (single-series charts) and a visually-hidden data table for screen
 * readers. Animation is intentionally off: polling must never replay a chart
 * entrance (see the motion rules in src/index.css).
 */
export function MetricChart({
  title,
  unit,
  data,
  series,
  type = 'area',
  height = 200,
  loading = false,
  paused = false,
}: MetricChartProps) {
  const uid = useMemo(() => `mc-${title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`, [title]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const visible = series.filter((s) => !hidden.has(s.key));

  const toggle = (key: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const primary = visible[0];
  // Ignore null gaps so min/max/current reflect real samples only.
  const values = primary
    ? data.map((d) => d[primary.key]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    : [];
  const summary =
    primary && values.length
      ? {
          min: Math.min(...values),
          max: Math.max(...values),
          current: values[values.length - 1],
        }
      : null;

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="w-full" style={{ height }} />
        </CardContent>
      </Card>
    );
  }

  const axis = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
      <XAxis
        dataKey="t"
        tickFormatter={shortTime}
        tick={{ ...AXIS_TICK }}
        tickLine={false}
        axisLine={false}
        minTickGap={28}
      />
      <YAxis
        tick={{ ...AXIS_TICK }}
        tickLine={false}
        axisLine={false}
        width={48}
        tickFormatter={(value) => formatNumber(Number(value), { maximumFractionDigits: 1 })}
      />
      <RechartsTooltip
        contentStyle={TOOLTIP_STYLE}
        labelStyle={TOOLTIP_LABEL_STYLE}
        labelFormatter={(label) => formatTime(String(label))}
        cursor={{ stroke: GRID_STROKE }}
        formatter={(value, name) => [
          unit
            ? `${formatNumber(Number(value), { maximumFractionDigits: 2 })} ${unit}`
            : formatNumber(Number(value), { maximumFractionDigits: 2 }),
          String(name),
        ]}
      />
    </>
  );

  const empty = data.length === 0;

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>{title}</CardTitle>
        {paused && (
          <UiTooltip content="Live polling is paused">
            <span>
              <Badge tone="warning">Paused</Badge>
            </span>
          </UiTooltip>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {empty ? (
          <div
            className="flex items-center justify-center rounded-md border border-dashed border-border text-sm text-muted"
            style={{ height }}
          >
            No samples in this window yet.
          </div>
        ) : (
          <div className="w-full" style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              {type === 'area' ? (
                <AreaChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                  <defs>
                    {visible.map((s) => (
                      <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={s.color} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={s.color} stopOpacity={0.02} />
                      </linearGradient>
                    ))}
                  </defs>
                  {axis}
                  {visible.map((s) => (
                    <Area
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      fill={`url(#${uid}-${s.key})`}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  ))}
                </AreaChart>
              ) : (
                <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                  {axis}
                  {visible.map((s) => (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}

        {/* Legend - swatch + label; clicking toggles the series (never colour alone). */}
        {series.length > 0 && (
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            {series.map((s) => {
              const off = hidden.has(s.key);
              return (
                <li key={s.key}>
                  <UiTooltip content={`${off ? 'Show' : 'Hide'} ${s.label} series`}>
                    <button
                      type="button"
                      aria-pressed={!off}
                      onClick={() => toggle(s.key)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-sm px-1 py-0.5 transition duration-fast focus-ring',
                        off ? 'text-muted/60' : 'text-fg hover:bg-surface-2',
                      )}
                    >
                      <span
                        aria-hidden
                        className="h-2 w-2 rounded-full border"
                        style={{ background: off ? 'transparent' : s.color, borderColor: s.color }}
                      />
                      {s.label}
                    </button>
                  </UiTooltip>
                </li>
              );
            })}
          </ul>
        )}

        {summary && (
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
            <div className="flex gap-1.5">
              <dt>Min</dt>
              <dd className="tabular-nums text-fg">
                {formatNumber(summary.min, { maximumFractionDigits: 1 })}
                {unit ? ` ${unit}` : ''}
              </dd>
            </div>
            <div className="flex gap-1.5">
              <dt>Max</dt>
              <dd className="tabular-nums text-fg">
                {formatNumber(summary.max, { maximumFractionDigits: 1 })}
                {unit ? ` ${unit}` : ''}
              </dd>
            </div>
            <div className="flex gap-1.5">
              <dt>Current</dt>
              <dd className="tabular-nums text-fg">
                {formatNumber(summary.current, { maximumFractionDigits: 1 })}
                {unit ? ` ${unit}` : ''}
              </dd>
            </div>
          </dl>
        )}

        {/* WCAG: visually-hidden data table so screen readers get the raw
            numbers. `sr-only` wraps the table in a block - a `<table>` laid out
            at min-content never clips overflow, so the class must be on a div. */}
        <div className="sr-only">
          <table aria-label={`${title} data table`}>
            <caption>{title}</caption>
            <thead>
              <tr>
                <th scope="col">Time</th>
                {series.map((s) => (
                  <th scope="col" key={s.key}>
                    {s.label}
                    {unit ? ` (${unit})` : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((point) => (
                <tr key={point.t}>
                  <th scope="row">{formatTime(point.t)}</th>
                  {series.map((s) => (
                    <td key={s.key}>{point[s.key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default MetricChart;
