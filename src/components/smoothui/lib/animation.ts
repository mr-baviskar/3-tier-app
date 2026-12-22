/**
 * Motion tokens — SLOW, SOFT, SMOOTH.
 *
 * Single easing curve cubic-bezier(0.22, 1, 0.36, 1). Timings mirror the CSS
 * tokens in src/index.css:
 *   hover/focus micro  250–350ms · UI enter/exit 400–500ms · overlays 500–600ms
 *   route 500–700ms · counters 800–1200ms · stagger 70–100ms
 * Springs are gentle (stiffness 80–120, damping 22–30, mass 1) — no bounce.
 * Transform/opacity only; every consumer switches to instant under
 * prefers-reduced-motion via `useReducedMotion()`.
 */
import type { Transition } from 'motion/react';

export const EASE_SOFT: [number, number, number, number] = [0.22, 1, 0.36, 1];
/** Back-compat aliases: same curve, so existing imports stay valid. */
export const EASE_OUT = EASE_SOFT;
export const EASE_IN_OUT = EASE_SOFT;
/** Linear ease — used by continuous marquees (Infinite Slider) so loops don't stutter. */
export const EASE_LINEAR = 'linear' as const;

/** Seconds (Motion uses seconds). */
export const DURATION_MICRO = 0.3; // hover / focus / press
export const DURATION_UI = 0.45; // dropdowns, tooltips, tabs, accordions
export const DURATION_OVERLAY = 0.55; // drawers, dialogs, sheets, toasts
export const DURATION_ROUTE = 0.6; // route transitions
export const DURATION_COUNT = 1.0; // number counters, chart updates
export const STAGGER = 0.08; // list / card stagger

/** Legacy names kept for existing call sites. */
export const DURATION_INSTANT = 0.2;
export const DURATION_QUICK = DURATION_MICRO;
export const DURATION_BASE = DURATION_UI;
export const DURATION_COMPLEX = DURATION_OVERLAY;

/** Gentle spring — low stiffness/overshoot keeps ops surfaces calm. */
export const spring: Transition = { type: 'spring', stiffness: 100, damping: 26, mass: 1 };
export const springSnappy: Transition = spring;

export const fadeUp: Transition = { duration: DURATION_UI, ease: EASE_SOFT };
export const fadeIn: Transition = { duration: DURATION_UI, ease: EASE_SOFT };
export const overlay: Transition = { duration: DURATION_OVERLAY, ease: EASE_SOFT };
export const route: Transition = { duration: DURATION_ROUTE, ease: EASE_SOFT };
export const count: Transition = { duration: DURATION_COUNT, ease: EASE_SOFT };
