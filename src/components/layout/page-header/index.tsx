import * as React from 'react';
import { cn } from '@/lib/utils';

export function PageHeader({
  className,
  variant = 'default',
  children,
  ...props
}: React.ComponentProps<'div'> & { variant?: 'default' | 'banner' }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 md:flex-row md:items-center md:justify-between',
        variant === 'banner'
          ? 'rounded-xl border border-[#D5E4FF] bg-gradient-to-r from-[#EEF4FF] via-[#E6F0FF] to-[#D8E7FF] p-6 shadow-xs dark:border-border dark:from-card dark:via-card dark:to-card'
          : 'pb-6',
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
      className={cn('text-2xl font-bold tracking-tight text-foreground', className)}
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
      className={cn('text-[14px] text-muted-foreground mt-1', className)}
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
      className={cn('flex items-center gap-3', className)}
      {...props}
    >
      {children}
    </div>
  );
}
