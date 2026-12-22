import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { cn } from '@/lib/utils';
import { springSnappy } from './lib/animation';

export interface AnimatedNumberProps {
  value: number;
  /** Format the animated value. Defaults to a locale-rounded integer. */
  format?: (value: number) => string;
  /** Decimal places when using the default formatter. */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  /** Disable the count-up (e.g. inside dense tables). */
  animate?: boolean;
}

/**
 * Count-up number with a Motion spring — the "Number Flow"-style KPI counter.
 * The real SmoothUI Number Flow is a stepped digit control; this is the same
 * spring-driven numeric core applied to inline KPI text, which is what an ops
 * dashboard actually needs. Honours `prefers-reduced-motion` and exposes the
 * final value to assistive tech immediately (the animation is decorative).
 */
export function AnimatedNumber({
  value,
  format,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
  animate = true,
}: AnimatedNumberProps) {
  const reduce = useReducedMotion();
  const source = useMotionValue(value);
  const spring = useSpring(source, springSnappy);
  const display = useTransform(spring, (v) => {
    const n = format ? format(v) : v.toFixed(decimals);
    return `${prefix}${n}${suffix}`;
  });

  // Keep the spring target in sync without re-mounting the component.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (!animate || reduce) spring.jump(value);
      else source.set(value);
      return;
    }
    source.set(value);
  }, [value, source, spring, animate, reduce]);

  if (!animate || reduce) {
    return (
      <span className={cn('tabular-nums', className)}>
        {prefix}
        {format ? format(value) : value.toFixed(decimals)}
        {suffix}
      </span>
    );
  }

  return (
    <motion.span className={cn('tabular-nums', className)} aria-label={`${prefix}${format ? format(value) : value.toFixed(decimals)}${suffix}`}>
      {display}
    </motion.span>
  );
}
