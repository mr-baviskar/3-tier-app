'use client';

import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import useMeasure from 'react-use-measure';
import { cn } from '@/lib/utils';
import { EASE_LINEAR } from './lib/animation';

/**
 * Vendored from SmoothUI "Infinite Slider"
 * (https://smoothui.dev/docs/components/infinite-slider). Duplicates its
 * children once and translates them continuously so the marquee loops
 * seamlessly. Honours `prefers-reduced-motion` (freezes at rest) and pauses on
 * hover when `speedOnHover` is supplied.
 *
 * Used for the AWS-services logo cloud on the landing page.
 */
export interface InfiniteSliderProps {
  children: React.ReactNode;
  className?: string;
  direction?: 'horizontal' | 'vertical';
  gap?: number;
  paused?: boolean;
  reverse?: boolean;
  speed?: number;
  speedOnHover?: number;
}

export function InfiniteSlider({
  children,
  gap = 16,
  speed = 100,
  paused = false,
  speedOnHover,
  direction = 'horizontal',
  reverse = false,
  className,
}: InfiniteSliderProps) {
  const [currentSpeed, setCurrentSpeed] = useState(speed);
  const [ref, { width, height }] = useMeasure();
  const translation = useMotionValue(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [key, setKey] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) {
      translation.set(0);
      return;
    }
    if (paused || currentSpeed <= 0) {
      setIsTransitioning(true);
      return;
    }

    let controls: { stop: () => void } | undefined;
    const size = direction === 'horizontal' ? width : height;
    const contentSize = size + gap;
    const from = reverse ? -contentSize / 2 : 0;
    const to = reverse ? 0 : -contentSize / 2;

    const distanceToTravel = Math.abs(to - from);
    const duration = distanceToTravel / currentSpeed;

    if (isTransitioning) {
      const remainingDistance = Math.abs(translation.get() - to);
      const transitionDuration = remainingDistance / currentSpeed;
      controls = animate(translation, [translation.get(), to], {
        duration: transitionDuration,
        ease: EASE_LINEAR,
        onComplete: () => {
          setIsTransitioning(false);
          setKey((prev) => prev + 1);
        },
      });
    } else {
      controls = animate(translation, [from, to], {
        duration,
        ease: EASE_LINEAR,
        onRepeat: () => translation.set(from),
        repeat: Number.POSITIVE_INFINITY,
        repeatDelay: 0,
        repeatType: 'loop',
      });
    }

    return controls?.stop;
  }, [key, paused, translation, currentSpeed, width, height, gap, isTransitioning, direction, reverse, reduce]);

  const hoverProps =
    speedOnHover === undefined
      ? {}
      : {
          onHoverEnd: () => {
            setIsTransitioning(true);
            setCurrentSpeed(speed);
          },
          onHoverStart: () => {
            setIsTransitioning(true);
            setCurrentSpeed(speedOnHover);
          },
        };

  return (
    <div className={cn('overflow-hidden', className)} aria-hidden>
      <motion.div
        ref={ref}
        className="flex w-max"
        style={{
          ...(direction === 'horizontal' ? { x: translation } : { y: translation }),
          flexDirection: direction === 'horizontal' ? 'row' : 'column',
          gap: `${gap}px`,
        }}
        {...hoverProps}
      >
        {children}
        {children}
      </motion.div>
    </div>
  );
}

export default InfiniteSlider;
