import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';

export function Slider({ className, 'aria-label': ariaLabel, ...props }: SliderPrimitive.SliderProps) {
  return (
    <SliderPrimitive.Root
      className={cn('relative flex w-full touch-none select-none items-center', className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-surface-2 border border-border">
        <SliderPrimitive.Range className="absolute h-full bg-brand" />
      </SliderPrimitive.Track>
      {/* The accessible name must live on the element with role="slider" (the
          thumb), otherwise screen readers announce the slider as "Value". */}
      <SliderPrimitive.Thumb
        className="block h-4 w-4 rounded-full border-2 border-brand bg-surface shadow-card transition duration-fast hover:scale-110 focus-ring"
        aria-label={ariaLabel ?? 'Value'}
      />
    </SliderPrimitive.Root>
  );
}
