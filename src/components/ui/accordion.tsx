import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AccordionCtx {
  isOpen: (id: string) => boolean;
  toggle: (id: string) => void;
}

const Ctx = createContext<AccordionCtx | null>(null);

/**
 * Lightweight, dependency-free accordion. Keyboard + screen-reader friendly
 * (each header is a real `<button>` with `aria-expanded`/`aria-controls`; each
 * panel is a labelled `role="region"`). Groups items; set
 * `allowMultiple={false}` for single-open behaviour.
 */
export function Accordion({
  children,
  allowMultiple = true,
  defaultOpen = [],
  className,
}: {
  children: ReactNode;
  allowMultiple?: boolean;
  defaultOpen?: string[];
  className?: string;
}) {
  const [open, setOpen] = useState<Set<string>>(new Set(defaultOpen));

  const value: AccordionCtx = {
    isOpen: (id) => open.has(id),
    toggle: (id) =>
      setOpen((prev) => {
        const next = new Set(allowMultiple ? prev : []);
        if (prev.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
  };

  return (
    <Ctx.Provider value={value}>
      <div className={cn('divide-y divide-border', className)}>{children}</div>
    </Ctx.Provider>
  );
}

export function AccordionItem({
  id,
  title,
  subtitle,
  meta,
  icon,
  defaultOpen = false,
  children,
  className,
}: {
  id: string;
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  icon?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const ctx = useContext(Ctx);
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const open = ctx ? ctx.isOpen(id) : localOpen;
  const toggle = () => (ctx ? ctx.toggle(id) : setLocalOpen((v) => !v));
  const uid = useId();
  const panelId = `${uid}-panel`;
  const btnId = `${uid}-btn`;

  return (
    <div className={cn('py-1', className)}>
      <h3>
        <button
          id={btnId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
          className="flex w-full items-center gap-3 rounded-md px-1 py-3 text-left transition duration-fast hover:bg-surface-2/60 focus-ring"
        >
          {icon && <span className="shrink-0 text-muted" aria-hidden>{icon}</span>}
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-fg">{title}</span>
            {subtitle && <span className="mt-0.5 block text-xs text-muted">{subtitle}</span>}
          </span>
          {meta && <span className="shrink-0">{meta}</span>}
          <ChevronDown
            className={cn('h-4 w-4 shrink-0 text-muted transition-transform duration-base', open && 'rotate-180')}
            aria-hidden
          />
        </button>
      </h3>
      {/* `hidden` keeps collapsed content out of the tab order and the
          accessibility tree — correctness over a fancy height animation. */}
      <div id={panelId} role="region" aria-labelledby={btnId} hidden={!open}>
        <div className="px-1 pb-4 pt-1 text-sm text-muted">{children}</div>
      </div>
    </div>
  );
}
