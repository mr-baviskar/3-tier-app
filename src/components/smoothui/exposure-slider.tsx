import {
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { type CSSProperties, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Vendored & adapted from SmoothUI "Exposure Slider"
 * (https://smoothui.dev/docs/components/exposure-slider) — iOS-style ticker
 * slider with a drag handle and a progress ring. Token names remapped
 * (`text-foreground`→`text-fg`, `max-w-125`→`max-w-[31.25rem]`, accent →
 * `rgb(var(--c-brand))`).
 *
 * Extended for the console: it can be **controlled** (`value`) and now reports a
 * live `aria-valuenow` to assistive tech as you drag (the upstream copy kept it
 * pinned to the initial value). Used for traffic load, fleet size and latency.
 */
export interface ExposureSliderProps {
  accentColor?: string;
  className?: string;
  /** Initial value when uncontrolled. */
  defaultValue?: number;
  /** Controlled value. Pass together with `onChange`. */
  value?: number;
  max?: number;
  min?: number;
  step?: number;
  onChange?: (value: number) => void;
  showIndicator?: boolean;
  label?: string;
  /** Optional formatter for the progress-ring readout. */
  formatValue?: (value: number) => string;
}

const NOTCH_WIDTH = 13;
const SPRING_CONFIG = { damping: 30, mass: 0.5, stiffness: 300 };
const DEFAULT_ACCENT = 'rgb(var(--c-brand))';

export function ExposureSlider({
  min = 0,
  max = 100,
  step = 1,
  defaultValue = 0,
  value,
  onChange,
  showIndicator = true,
  accentColor,
  label = 'Value',
  formatValue,
  className,
}: ExposureSliderProps) {
  const reduce = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const uid = useId();

  const initial = value ?? defaultValue;
  const count = Math.floor((max - min) / step) + 1;
  const centerIndex = Math.floor((initial - min) / step);

  const [live, setLive] = useState(initial);

  const rawX = useMotionValue(0);
  const springX = useSpring(rawX, SPRING_CONFIG);
  const x = reduce ? rawX : springX;

  const currentValue = useTransform(x, (latest) => {
    const indexOffset = Math.round(-latest / NOTCH_WIDTH);
    return Math.max(min, Math.min(max, (centerIndex + indexOffset) * step + min));
  });
  const displayValue = useTransform(currentValue, (v) => Math.round(v));
  const normalizedValue = useTransform(currentValue, [min, max], [-1, 1]);

  const valueFromX = useCallback(() => {
    const indexOffset = Math.round(-rawX.get() / NOTCH_WIDTH);
    return Math.max(min, Math.min(max, (centerIndex + indexOffset) * step + min));
  }, [rawX, centerIndex, min, max, step]);

  const commit = useCallback(
    (next: number) => {
      setLive(next);
      onChange?.(next);
    },
    [onChange],
  );

  // Keep a controlled slider in sync when the caller changes the value
  // (e.g. "Recover" resets the fleet size).
  useEffect(() => {
    if (value === undefined) return;
    const index = Math.max(0, Math.min(count - 1, Math.round((value - min) / step)));
    rawX.set((centerIndex - index) * NOTCH_WIDTH);
    setLive(value);
  }, [value, min, step, count, centerIndex, rawX]);

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent) => {
      const startX = e.clientX;
      const startOffset = rawX.get();
      const maxOffset = (count - 1 - centerIndex) * NOTCH_WIDTH;
      const minOffset = -centerIndex * NOTCH_WIDTH;

      const handleMove = (moveEvent: PointerEvent) => {
        const delta = moveEvent.clientX - startX;
        rawX.set(Math.max(-maxOffset, Math.min(-minOffset, startOffset + delta)));
        commit(Math.round(valueFromX()));
      };
      const handleUp = () => {
        rawX.set(Math.round(rawX.get() / NOTCH_WIDTH) * NOTCH_WIDTH);
        commit(Math.round(valueFromX()));
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    },
    [rawX, centerIndex, count, commit, valueFromX],
  );

  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <div
      className={cn('flex w-full max-w-[31.25rem] flex-col items-center gap-3 text-fg', className)}
      style={{ '--es-accent': accentColor ?? DEFAULT_ACCENT } as CSSProperties}
    >
      {showIndicator ? (
        <ProgressCircle displayValue={displayValue} normalizedValue={normalizedValue} formatValue={formatValue} />
      ) : null}

      <div
        className="relative flex h-10 w-full items-center justify-center"
        style={{
          maskImage: 'linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%)',
        }}
      >
        <div
          ref={containerRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={live}
          aria-valuetext={formatValue ? formatValue(live) : String(live)}
          onPointerDown={handlePointerDown}
          onKeyDown={(e) => {
            const dir =
              e.key === 'ArrowRight' || e.key === 'ArrowUp'
                ? 1
                : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
                  ? -1
                  : 0;
            if (!dir) return;
            e.preventDefault();
            const next = Math.max(min, Math.min(max, valueFromX() + dir * step));
            rawX.set((centerIndex - Math.round((next - min) / step)) * NOTCH_WIDTH);
            commit(next);
          }}
          className="relative h-full w-full cursor-grab select-none active:cursor-grabbing focus-ring"
          style={{ padding: `0 calc(50% - ${NOTCH_WIDTH / 2}px)`, touchAction: 'pan-y' }}
        >
          <motion.ul className="relative m-0 flex h-full list-none items-center p-0" style={{ marginLeft: -centerIndex * NOTCH_WIDTH, x }}>
            {items.map((i) => (
              <Notch centerIndex={centerIndex} index={i} key={i} x={x} />
            ))}
          </motion.ul>
        </div>
      </div>
      <span id={uid} className="sr-only">
        {label}: {formatValue ? formatValue(live) : live}
      </span>
    </div>
  );
}

function Notch({ index, centerIndex, x }: { index: number; centerIndex: number; x: MotionValue<number> }) {
  const distance = useTransform(x, (latest) => Math.abs(index - (centerIndex + -latest / NOTCH_WIDTH)));
  const opacity = useTransform(distance, [0, 1, 3], [1, 0.6, 0.3]);
  const clipTop = useTransform(distance, [0, 1, 2], [0, 30, 50]);
  const clipPath = useTransform(clipTop, (v) => `inset(${v}% 0px 0px)`);
  const isCenter = useTransform(distance, (d) => d < 0.5);
  const bg = useTransform(isCenter, (center) => (center ? 'var(--es-accent)' : 'currentColor'));

  return (
    <li className="relative flex-shrink-0 flex-grow-0" style={{ height: 'fit-content' }}>
      <div style={{ padding: '0 5px' }}>
        <motion.div
          className="rounded-sm"
          style={{ backgroundColor: bg, clipPath, height: 40, opacity, width: 3, willChange: 'clip-path, opacity' }}
        />
      </div>
    </li>
  );
}

function ProgressCircle({
  normalizedValue,
  displayValue,
  formatValue,
}: {
  normalizedValue: MotionValue<number>;
  displayValue: MotionValue<number>;
  formatValue?: (value: number) => string;
}) {
  const positiveDash = useTransform(normalizedValue, (v) => (v > 0 ? `${v} ${1 - v}` : '0 1'));
  const color = useTransform(normalizedValue, (v) => (Math.abs(v) > 0.01 ? 'var(--es-accent)' : 'currentColor'));
  const text = useTransform(displayValue, (v) => (formatValue ? formatValue(v) : String(v)));

  return (
    <div className="relative flex h-[75px] w-[75px] items-center justify-center">
      <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 100 100">
        <circle cx="50" cy="50" fill="currentColor" fillOpacity={0.067} r="48" stroke="currentColor" strokeOpacity={0.3} strokeWidth="3" />
        <motion.circle
          cx="50"
          cy="50"
          fill="none"
          pathLength={1}
          r="48"
          stroke="var(--es-accent)"
          strokeDasharray={positiveDash}
          strokeDashoffset={0}
          strokeWidth="3"
          style={{ transform: 'rotate(-90deg)', transformBox: 'fill-box', transformOrigin: '50% 50%' }}
        />
      </svg>
      <motion.span className="absolute text-lg font-semibold tabular-nums" style={{ color }}>
        {text}
      </motion.span>
    </div>
  );
}
