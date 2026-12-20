import * as React from 'react';
import { cn } from '@/lib/utils';

export function PageHeader({
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { variant?: 'default' | 'banner' }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 pb-1 md:flex-row md:items-end md:justify-between',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function PageHeaderHeading({
  className,
  children,
  ...props
}: React.ComponentProps<'h1'>) {
  return (
    <h1
      className={cn('text-[30px] leading-[1.12] font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]', className)}
      {...props}
    >
      {children}
    </h1>
  );
}

export function PageHeaderDescription({
  className,
  children,
  ...props
}: React.ComponentProps<'p'>) {
  return (
    <p
      className={cn('mt-1.5 text-[13.5px] text-muted-foreground', className)}
      {...props}
    >
      {children}
    </p>
  );
}

export function PageHeaderActions({
  className,
  children,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('flex flex-wrap items-center gap-2', className)}
      {...props}
    >
      {children}
    </div>
  );
}
