import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ContainerWidth = 'auth' | 'prose' | 'landing' | 'content' | 'full';

const MAX_WIDTH: Record<ContainerWidth, string> = {
  auth: 'max-w-[440px]',
  prose: 'max-w-[48rem]',
  landing: 'max-w-[72rem]',
  content: 'max-w-[100rem]',
  full: 'max-w-none',
};

/**
 * The ONE shared page shell. Every page, header, auth screen, footer, nav and
 * toast area wraps its content in this so the inline gutter is identical
 * everywhere and nothing can touch the screen edge.
 *
 * Gutter = clamp(16px, 5vw, 24px) + env(safe-area-inset-left/right), so it
 * survives notches, rounded corners, foldables and ultrawide displays, and can
 * never be 0px.
 */
export function Container({
  children,
  as: Tag = 'div',
  width = 'content',
  className,
  ...rest
}: {
  children: ReactNode;
  as?: ElementType;
  width?: ContainerWidth;
  className?: string;
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cn('mx-auto w-full min-w-0', MAX_WIDTH[width], className)}
      style={{
        paddingLeft: 'calc(clamp(16px, 5vw, 24px) + env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(clamp(16px, 5vw, 24px) + env(safe-area-inset-right, 0px))',
        ...rest.style,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
