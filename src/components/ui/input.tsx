import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const base =
  'w-full rounded-md border border-border bg-surface px-3 text-fg placeholder:text-muted/70 ' +
  'transition duration-fast focus-ring disabled:cursor-not-allowed disabled:opacity-60 ' +
  'aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger/50';

/**
 * Text input. Fixed at 16px on small screens (iOS Safari zooms the page under
 * 16px) and 14px from `md` up. Min height 44px keeps the touch target large
 * enough on phones.
 */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(base, 'h-11 text-base md:h-10 md:text-sm', className)}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, rows = 4, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(base, 'min-h-[88px] py-2.5 text-base leading-relaxed md:text-sm', className)}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';
