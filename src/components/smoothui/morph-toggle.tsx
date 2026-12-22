import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { type KeyboardEvent, type ReactNode, useCallback, useState } from 'react';
import { cn } from '@/lib/utils';
import { spring } from './lib/animation';

/**
 * Vendored & adapted from SmoothUI "Morph Toggle"
 * (https://smoothui.dev/docs/components/morph-toggle) — the registry source
 * uses shadcn token names; here it is mapped onto this project's tokens
 * (`bg-background`→`bg-surface`, `bg-muted-foreground`→`bg-muted`, `ring-*`→
 * the shared `focus-ring` utility).
 */
export interface MorphToggleProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  variant?: 'default' | 'morph' | 'icon';
  icons?: { on: ReactNode; off: ReactNode };
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  label?: string;
  className?: string;
}

const SIZES = {
  lg: { icon: 'size-3.5', thumb: 'size-6', thumbTranslate: 24, track: 'w-[52px] h-7' },
  md: { icon: 'size-3', thumb: 'size-5', thumbTranslate: 20, track: 'w-11 h-6' },
  sm: { icon: 'size-2.5', thumb: 'size-4', thumbTranslate: 16, track: 'w-9 h-5' },
} as const;

export function MorphToggle({
  checked: controlledChecked,
  defaultChecked = false,
  onChange,
  variant = 'default',
  icons,
  size = 'md',
  disabled = false,
  label,
  className,
}: MorphToggleProps) {
  const reduce = useReducedMotion();
  const [internal, setInternal] = useState(defaultChecked);
  const isControlled = controlledChecked !== undefined;
  const checked = isControlled ? controlledChecked : internal;

  const handleToggle = useCallback(() => {
    if (disabled) return;
    const next = !checked;
    if (!isControlled) setInternal(next);
    onChange?.(next);
  }, [checked, disabled, isControlled, onChange]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleToggle();
      }
    },
    [handleToggle],
  );

  const cfg = SIZES[size];
  const thumbRadius = variant !== 'morph' || reduce ? 9999 : checked ? 9999 : 6;
  const translateX = checked ? cfg.thumbTranslate : 0;

  return (
    <button
      role="switch"
      type="button"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      className={cn(
        // 44px min touch target via padded hit area, visual track stays compact.
        'relative inline-flex shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-fast before:absolute before:-inset-2 before:content-[""]',
        'focus-ring',
        checked ? 'bg-brand' : 'bg-muted/40',
        disabled && 'cursor-not-allowed opacity-50',
        cfg.track,
        className,
      )}
    >
      <motion.span
        animate={reduce ? { x: translateX } : { borderRadius: thumbRadius, x: translateX }}
        initial={false}
        style={{ borderRadius: thumbRadius }}
        transition={reduce ? { duration: 0 } : spring}
        className={cn(
          'pointer-events-none relative flex items-center justify-center rounded-full border border-border bg-surface shadow-card',
          cfg.thumb,
        )}
      >
        {variant === 'icon' && icons && (
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              key={checked ? 'on' : 'off'}
              initial={reduce ? { opacity: 0 } : { opacity: 0, rotate: 90, scale: 0.5 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, rotate: -90, scale: 0.5 }}
              transition={reduce ? { duration: 0 } : spring}
              className={cn('flex items-center justify-center text-muted', cfg.icon)}
            >
              {checked ? icons.on : icons.off}
            </motion.span>
          </AnimatePresence>
        )}
      </motion.span>
    </button>
  );
}
