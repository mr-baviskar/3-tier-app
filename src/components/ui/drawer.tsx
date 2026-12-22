import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Drawer = DialogPrimitive.Root;
export const DrawerTrigger = DialogPrimitive.Trigger;
export const DrawerClose = DialogPrimitive.Close;
export const DrawerTitle = DialogPrimitive.Title;
export const DrawerDescription = DialogPrimitive.Description;

type Side = 'right' | 'left' | 'bottom' | 'top';

const sides: Record<Side, string> = {
  right: 'inset-y-0 right-0 h-dvh w-[min(92vw,26rem)] border-l data-[state=open]:animate-slide-in-right',
  left: 'inset-y-0 left-0 h-dvh w-[min(92vw,26rem)] border-r data-[state=open]:animate-slide-in-left',
  bottom: 'inset-x-0 bottom-0 max-h-[88dvh] rounded-t-xl border-t data-[state=open]:animate-slide-in-up',
  top: 'inset-x-0 top-0 max-h-[88dvh] rounded-b-xl border-b data-[state=open]:animate-slide-in-down',
};

/**
 * Slide-over panel built on Radix Dialog. On phones prefer `side="bottom"` so
 * it reads as a native sheet; on desktop `side="right"` is the default drawer.
 * Radix handles focus trapping, scroll lock and `Esc` for free.
 */
export function DrawerContent({
  className,
  children,
  side = 'right',
  hideClose,
  ...props
}: DialogPrimitive.DialogContentProps & { side?: Side; hideClose?: boolean }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-fade-in" />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-50 flex flex-col border-border bg-surface shadow-pop focus:outline-none',
          'safe-bottom safe-x',
          sides[side],
          className,
        )}
        {...props}
      >
        {children}
        {!hideClose && (
          <DialogPrimitive.Close
            className="tap-target absolute right-3 top-3 grid place-items-center rounded-sm p-1 text-muted transition duration-fast hover:bg-surface-2 hover:text-fg focus-ring"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DrawerHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 border-b border-border p-5 pr-12', className)} {...props} />;
}

export function DrawerFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mt-auto flex items-center gap-2 border-t border-border p-5', className)} {...props} />;
}
