'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
  className?: string;
  /** Marks the bar as updating while the next page/query is in flight. */
  isBusy?: boolean;
}

/**
 * Compact page navigation bar displaying the visible item range and
 * Previous / Next controls for paginated campus queues and issue directories.
 */
export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'issues',
  className,
  isBusy = false,
}: PaginationBarProps) {
  if (totalItems === 0 || totalPages <= 1) {
    return null;
  }

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div
      aria-busy={isBusy || undefined}
      className={cn(
        'mica-surface flex flex-col gap-2.5 rounded-lg px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:py-2.5',
        className
      )}
    >
      <p className="font-mono tabular-nums">
        Showing <span className="font-semibold text-foreground">{start}</span>–
        <span className="font-semibold text-foreground">{end}</span> of{' '}
        <span className="font-semibold text-foreground">{totalItems}</span> {itemLabel}
      </p>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="h-8 flex-1 gap-1.5 px-3 text-[13px] max-md:h-11 sm:flex-none sm:text-xs"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </Button>
        <span className="shrink-0 px-1.5 font-mono text-[12px] font-medium text-foreground tabular-nums">
          {page} / {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="h-8 flex-1 gap-1.5 px-3 text-[13px] max-md:h-11 sm:flex-none sm:text-xs"
        >
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
