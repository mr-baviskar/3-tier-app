import { useId } from 'react';
import { cn } from '@/lib/utils';
import { Tooltip } from '@/components/ui/tooltip';

/**
 * Dependency-free inline SVG sparkline. Scales to its container via `viewBox`
 * (no Recharts/ResponsiveContainer cost), so it is cheap enough to drop into
 * every KPI card. Purely decorative: pass `aria-label` when the surrounding
 * text does not already convey the trend, otherwise it is `aria-hidden`.
 */
export function Sparkline({
  data,
  className,
  color = 'currentColor',
  fill = true,
  label,
}: {
  data: number[];
  className?: string;
  /** Any CSS colour — defaults to the current text colour. */
  color?: string;
  /** Fill the area under the line with a soft gradient. */
  fill?: boolean;
  /** Accessible name; when omitted the SVG is hidden from assistive tech. */
  label?: string;
}) {
  const gradientId = useId();
  const points = data.filter((n) => Number.isFinite(n));
  if (points.length < 2) return null;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const stepX = 100 / (points.length - 1);
  const y = (n: number) => 30 - ((n - min) / span) * 28;
  const line = points.map((n, i) => `${(i * stepX).toFixed(2)},${y(n).toFixed(2)}`).join(' ');
  const area = `0,32 ${line} 100,32`;

  const chart = (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className={cn('h-8 w-full', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {fill && (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <polygon points={area} fill={`url(#${gradientId})`} />
        </>
      )}
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );

  if (!label) return chart;
  return <Tooltip content={label}>{chart}</Tooltip>;
}
