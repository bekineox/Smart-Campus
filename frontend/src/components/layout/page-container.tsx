import * as React from 'react';
import { cn } from '@/lib/utils';

type PageContainerSize = 'default' | 'narrow' | 'wide';

const SIZE_CLASSES: Record<PageContainerSize, string> = {
  narrow: 'max-w-4xl',
  default: 'max-w-7xl',
  wide: 'max-w-[1440px]',
};

export function PageContainer({
  size = 'default',
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { size?: PageContainerSize }) {
  return (
    <div
      className={cn(
        'mx-auto w-full space-y-6 px-4 pt-3 pb-10 sm:px-6 lg:px-8',
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
