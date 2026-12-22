import type { CSSProperties } from 'react';

/**
 * SVG-safe hex palette. CSS design tokens are RGB triplets (`--c-brand: 184 101 10`)
 * so `var(--c-brand)` is NOT a valid SVG colour — charts must use literal hex.
 *
 * Rules: status tokens + neutral grays only, max 4–5 hues, never a rainbow.
 * Status is always shown as icon/text + colour, never colour alone.
 */
export const CHART_COLORS = {
  /** One accent (matches --c-brand). */
  accent: '#B8650A',
  success: '#2F7A4B',
  warning: '#A87315',
  danger: '#B03F2A',
  info: '#3F6F9A',
  neutral: '#8A918B',
  // Legacy aliases — every one resolves to a token hue above, never a new colour.
  brand: '#B8650A',
  muted: '#8A918B',
  violet: '#3F6F9A',
  pink: '#B03F2A',
  indigo: '#3F6F9A',
} as const;

/** Back-compat alias so existing call sites keep working. */
export const ACCENT = CHART_COLORS.accent;

/** Ordered palette for series that don't specify their own colour (5 hues max). */
export const CHART_PALETTE = [
  CHART_COLORS.accent,
  CHART_COLORS.info,
  CHART_COLORS.success,
  CHART_COLORS.warning,
  CHART_COLORS.danger,
] as const;

/** Muted axis tick styling shared by every chart. */
export const AXIS_TICK = { fill: CHART_COLORS.neutral, fontSize: 11 } as const;

/** Subtle grid line colour, tuned to be legible on light and dark surfaces. */
export const GRID_STROKE = 'rgba(138, 145, 139, 0.28)';

/** Tooltip chrome — tokens resolve here because it is DOM, not SVG. */
export const TOOLTIP_STYLE: CSSProperties = {
  background: 'rgb(var(--c-surface))',
  border: '1px solid rgb(var(--c-border))',
  borderRadius: 8,
  fontSize: 12,
  color: 'rgb(var(--c-fg))',
  boxShadow: '0 6px 20px rgb(0 0 0 / 0.10)',
};

export const TOOLTIP_LABEL_STYLE: CSSProperties = {
  color: 'rgb(var(--c-muted))',
  marginBottom: 4,
};

/**
 * Accent colour per topology node kind — drawn only from the token hues above
 * so the diagram stays inside the palette.
 */
export const KIND_COLORS: Record<string, string> = {
  external: CHART_COLORS.neutral,
  network: CHART_COLORS.info,
  edge: CHART_COLORS.accent,
  security: CHART_COLORS.danger,
  storage: CHART_COLORS.warning,
  compute: CHART_COLORS.success,
  database: CHART_COLORS.info,
  observability: CHART_COLORS.neutral,
};

export function kindColor(kind: string, fallback: string = CHART_COLORS.neutral): string {
  return KIND_COLORS[kind] ?? fallback;
}
