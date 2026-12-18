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
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn(
        'mica-surface flex flex-col items-center justify-center rounded-lg px-6 py-14 text-center',
        className
      )}
      {...props}
    >
      <Loader2 className="mb-3 h-6 w-6 animate-spin text-[var(--accent-signal)]" aria-hidden="true" />
      <p className="text-[13px] font-medium text-muted-foreground">{message}</p>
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
    <div className={cn('grid gap-3', columns, className)} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="mica-surface rounded-lg p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 shrink-0 rounded-md bg-muted animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-20 rounded bg-muted animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-muted animate-pulse" />
            </div>
            <div className="h-5.5 w-20 rounded-md bg-muted animate-pulse" />
          </div>
          <div className="flex gap-2">
            <div className="h-3 w-24 rounded bg-muted animate-pulse" />
            <div className="h-3 w-28 rounded bg-muted animate-pulse" />
          </div>
          <div className="flex justify-between border-t border-border pt-3">
            <div className="h-3 w-24 rounded bg-muted animate-pulse" />
            <div className="h-5.5 w-14 rounded-md bg-muted animate-pulse" />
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
    <div className="mica-surface overflow-hidden rounded-lg" aria-busy="true" aria-label="Loading table">
      <div className="border-b border-border bg-muted/50 px-4 py-3">
        <div className="h-3.5 w-40 rounded bg-muted animate-pulse" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="grid gap-4 px-4 py-3.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, colIdx) => (
              <div key={colIdx} className="h-3.5 rounded bg-muted animate-pulse" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
