import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Tooltip } from './tooltip';

type Size = 'sm' | 'md' | 'lg';

const sizes: Record<Size, string> = {
  sm: 'h-8 w-8 [&_svg]:h-3.5 [&_svg]:w-3.5',
  md: 'h-9 w-9 [&_svg]:h-4 [&_svg]:w-4',
  lg: 'h-11 w-11 [&_svg]:h-5 [&_svg]:w-5',
};

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required accessible name — also becomes the tooltip text. */
  label: string;
  size?: Size;
  /** Set to `false` to render without a tooltip. */
  tooltip?: boolean;
  variant?: 'ghost' | 'outline' | 'solid';
}

/**
 * Square, minimum-44px-on-touch icon button. The accessible name comes from
 * `label` (never from the icon), and the same text drives a hover/focus tooltip.
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, label, size = 'md', tooltip = true, variant = 'ghost', children, ...props }, ref) => {
    const variants = {
      ghost: 'text-muted hover:bg-surface-2 hover:text-fg',
      outline: 'border border-border text-muted hover:border-brand/40 hover:text-fg',
      solid: 'bg-brand text-brand-fg hover:brightness-110',
    } as const;

    const button = (
      <button
        ref={ref}
        type="button"
        aria-label={label}
        title={tooltip ? undefined : label}
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-md transition duration-fast focus-ring disabled:pointer-events-none disabled:opacity-60',
          sizes[size],
          variants[variant],
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );

    if (!tooltip) return button;
    return <Tooltip content={label}>{button}</Tooltip>;
  },
);
IconButton.displayName = 'IconButton';

/** Convenience wrapper: an IconButton paired with a visible text label. */
export function IconTextButton({
  icon,
  children,
  ...props
}: IconButtonProps & { icon: ReactNode }) {
  return (
    <IconButton {...props} className={cn('w-auto gap-1.5 px-2.5', props.className)}>
      {icon}
      <span className="text-xs font-medium">{children}</span>
    </IconButton>
  );
}
