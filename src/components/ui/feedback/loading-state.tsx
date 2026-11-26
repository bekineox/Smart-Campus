import * as React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps extends React.ComponentProps<'div'> {
  message?: string;
}

export function LoadingState({
  className,
  message = 'Loading...',
  ...props
}: LoadingStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-border bg-card py-16 px-6 text-center shadow-card',
        className
      )}
      {...props}
    >
      <Loader2 className="mb-4 h-8 w-8 animate-spin text-primary" />
      <p className="text-sm font-medium text-foreground">{message}</p>
    </div>
  );
}

export function CardSkeletonList({
  count = 6,
  columns = 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  className,
}: {
  count?: number;
  columns?: string;
  className?: string;
}) {
  return (
    <div className={cn('grid gap-4', columns, className)} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-border bg-card p-5 shadow-card space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 shrink-0 rounded-lg bg-secondary animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-20 rounded bg-secondary animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-secondary animate-pulse" />
            </div>
            <div className="h-6 w-20 rounded-md bg-secondary animate-pulse" />
          </div>
          <div className="flex gap-2">
            <div className="h-3 w-24 rounded bg-secondary animate-pulse" />
            <div className="h-3 w-28 rounded bg-secondary animate-pulse" />
          </div>
          <div className="flex justify-between border-t border-border/60 pt-3">
            <div className="h-3 w-24 rounded bg-secondary animate-pulse" />
            <div className="h-6 w-14 rounded-md bg-secondary animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 5,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card" aria-busy="true" aria-label="Loading table">
      <div className="border-b border-border bg-secondary/40 px-6 py-4">
        <div className="h-4 w-40 rounded bg-secondary animate-pulse" />
      </div>
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="grid gap-4 px-6 py-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, colIdx) => (
              <div key={colIdx} className="h-4 rounded bg-secondary animate-pulse" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
