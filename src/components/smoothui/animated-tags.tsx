'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CircleX, Plus } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Vendored & adapted from SmoothUI "Animated Tags"
 * (https://smoothui.dev/docs/components/animated-tags). Registry source uses
 * shadcn token names; here they are mapped onto this project's tokens
 * (`bg-primary`→`bg-brand`, `text-primary-foreground`→`text-brand-fg`,
 * `bg-background`→`bg-surface`). The upstream fixed `w-[300px]` container is
 * made fluid so it can host filter chips on any width.
 *
 * Used for service / environment / severity filter chips. Selected chips are
 * real buttons (removable), unselected chips add themselves back — motion is
 * disabled under `prefers-reduced-motion`.
 */
export interface AnimatedTagsProps {
  /** Options that are *not yet* selected. */
  initialTags?: string[];
  /** Controlled selection. Leave undefined to let the component own it. */
  selectedTags?: string[];
  onChange?: (selected: string[]) => void;
  /** Render the "Selected" label + container (default true). */
  showSelectedRow?: boolean;
  className?: string;
}

export function AnimatedTags({
  initialTags = [],
  selectedTags: controlledSelectedTags,
  onChange,
  showSelectedRow = true,
  className,
}: AnimatedTagsProps) {
  const [internalSelected, setInternalSelected] = useState<string[]>([]);
  const reduce = useReducedMotion();

  const selected = controlledSelectedTags ?? internalSelected;
  const available = initialTags.filter((tag) => !selected.includes(tag));

  const commit = (next: string[]) => {
    setInternalSelected(next);
    onChange?.(next);
  };

  const add = (tag: string) => commit([...selected, tag]);
  const remove = (tag: string) => commit(selected.filter((t) => t !== tag));

  const chipMotion = reduce
    ? {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 0, transition: { duration: 0 } },
        transition: { duration: 0 },
      }
    : {
        initial: { filter: 'blur(4px)', opacity: 0, y: 12 },
        animate: { filter: 'blur(0px)', opacity: 1, y: 0 },
        exit: { filter: 'blur(4px)', opacity: 0, y: -12 },
        transition: { type: 'spring' as const, bounce: 0, duration: 0.25 },
      };

  return (
    <div className={cn('flex w-full flex-col gap-3', className)}>
      {showSelectedRow && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">Selected</span>
          <div className="flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-2">
            <AnimatePresence initial={false}>
              {selected.map((tag) => (
                <motion.button
                  key={tag}
                  type="button"
                  layout
                  onClick={() => remove(tag)}
                  aria-label={`Remove ${tag}`}
                  className="focus-ring flex items-center gap-1.5 rounded-md border border-transparent bg-brand px-2.5 py-1 text-xs font-medium text-brand-fg transition-colors hover:brightness-110"
                  {...chipMotion}
                >
                  {tag}
                  <CircleX aria-hidden className="shrink-0" size={14} />
                </motion.button>
              ))}
              {selected.length === 0 && (
                <span className="px-1 text-xs text-muted">No filters applied — showing everything.</span>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <AnimatePresence initial={false}>
          {available.map((tag) => (
            <motion.button
              key={tag}
              type="button"
              layout
              onClick={() => add(tag)}
              aria-label={`Add ${tag}`}
              aria-pressed={false}
              className="focus-ring flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-fg transition-colors hover:border-brand/40 hover:text-brand"
              {...chipMotion}
            >
              {tag}
              <Plus aria-hidden className="shrink-0 text-muted" size={13} />
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default AnimatedTags;
