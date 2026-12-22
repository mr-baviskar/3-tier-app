import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Platform UI fonts only — no web-font request, so there is nothing
      // render-blocking and no font-swap layout shift (better LCP/CLS).
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', 'monospace'],
      },
      // Fluid type scale. Every step is a clamp() between a 320px floor and a
      // ~1440px ceiling, so headings breathe on large screens without ever
      // overflowing the 320px viewport. See the "Type scale" section in the
      // design-tokens block of src/index.css.
      fontSize: {
        'fluid-display': ['clamp(2rem, 1.15rem + 3.6vw, 3.75rem)', { lineHeight: '1.05', letterSpacing: '-0.025em' }],
        'fluid-h1': ['clamp(1.6rem, 1.25rem + 1.6vw, 2.4rem)', { lineHeight: '1.12', letterSpacing: '-0.02em' }],
        'fluid-h2': ['clamp(1.3rem, 1.1rem + 0.9vw, 1.8rem)', { lineHeight: '1.18', letterSpacing: '-0.015em' }],
        'fluid-h3': ['clamp(1.12rem, 1.02rem + 0.5vw, 1.35rem)', { lineHeight: '1.25' }],
        'fluid-body': ['clamp(0.9375rem, 0.9rem + 0.25vw, 1.0625rem)', { lineHeight: '1.65' }],
      },
      colors: {
        // Design tokens are driven by CSS variables so themes switch instantly
        // without a flash. See src/styles/tokens.css.
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--c-surface-2) / <alpha-value>)',
        border: 'rgb(var(--c-border) / <alpha-value>)',
        fg: 'rgb(var(--c-fg) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        brand: {
          DEFAULT: 'rgb(var(--c-brand) / <alpha-value>)',
          fg: 'rgb(var(--c-brand-fg) / <alpha-value>)',
        },
        success: 'rgb(var(--c-success) / <alpha-value>)',
        warning: 'rgb(var(--c-warning) / <alpha-value>)',
        danger: 'rgb(var(--c-danger) / <alpha-value>)',
        info: 'rgb(var(--c-info) / <alpha-value>)',
      },
      // Radius 6–10px only (no big soft-radius card grids).
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '10px',
        xl: '10px',
      },
      // Minimal shadows — differentiation comes from 1px borders, not glow.
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.05)',
        pop: '0 6px 20px rgb(0 0 0 / 0.10)',
      },
      spacing: {
        // 4/8px rhythm helpers beyond Tailwind defaults
        18: '4.5rem',
      },
      screens: {
        // Breakpoints aligned with the required device matrix (Phase 2).
        xs: '360px',
        fold: '320px',
        '3xl': '1920px',
        '4xl': '2560px',
      },
      // Motion tokens — SLOW, SOFT, SMOOTH. Micro 300ms, UI 450ms, overlays 450ms.
      transitionDuration: {
        fast: '250ms',
        base: '300ms',
        slow: '450ms',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        // Opacity-only fade for the landing nav overlay (backdrop + panel). No
        // transform, so the panel never gets promoted to its own GPU layer and
        // cannot be painted semi-transparently. See the popper guard in index.css.
        fade: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        // NOTE: there is intentionally no entrance animation for floating
        // popovers (select menus, tooltips, dropdowns) any more. They sit
        // directly on top of other content and are portaled above the page, so
        // animating them (transform or opacity) promotes them to their own GPU
        // layer — which some Chromium + Windows GPU paths then paint
        // semi-transparently, letting the page behind bleed through. They now
        // appear instantly. See src/index.css for the matching popper guard.
        // Centered-dialog entrance. The dialog is positioned with
        // `left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2`, so the animation
        // MUST carry that same translate — otherwise `fill-mode: both` freezes a
        // bare `scale()` and the transform utilities are overridden, pushing the
        // modal to the bottom-right instead of the center.
        'dialog-in': {
          from: { opacity: '0', transform: 'translate(-50%, -50%) scale(0.97)' },
          to: { opacity: '1', transform: 'translate(-50%, -50%) scale(1)' },
        },
        dash: {
          to: { strokeDashoffset: '0' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-up': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
        'slide-in-down': {
          from: { transform: 'translateY(-100%)' },
          to: { transform: 'translateY(0)' },
        },
      },
      // Slow, soft, smooth — transform/opacity only, gentle easing, no bounce.
      animation: {
        'fade-in': 'fade-in 450ms cubic-bezier(0.22, 1, 0.36, 1) both',
        fade: 'fade 250ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'dialog-in': 'dialog-in 550ms cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer: 'shimmer 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite',
        'slide-in-right': 'slide-in-right 550ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-left': 'slide-in-left 550ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-up': 'slide-in-up 550ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-down': 'slide-in-down 550ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [typography],
};
