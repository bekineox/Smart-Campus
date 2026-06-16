'use client';

import { cn } from '@/lib/utils';
import type { AffectedBreakdownItem } from '@smart-campus/shared';

export function AffectedAreasBreakdown({
  items,
  className,
}: {
  items: AffectedBreakdownItem[];
  className?: string;
}) {
  if (items.length === 0) {
    return (
      <div
        className={cn(
          'rounded-xl border border-dashed border-border bg-secondary/30 p-5 text-center',
          className
        )}
      >
        <p className="text-[13px] font-semibold text-foreground">No location data yet</p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Affected students can share building and floor details when marking themselves.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card p-5 shadow-card',
        className
      )}
    >
      <h3 className="mb-4 text-[16px] font-bold text-foreground">Affected Areas</h3>
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={`${item.building}-${item.floor ?? 'none'}`}
            className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0"
          >
            <p className="text-[13px] font-medium text-foreground">{item.label}</p>
            <p className="shrink-0 text-[14px] font-bold text-rose-500">
              {item.count} {item.count === 1 ? 'student' : 'students'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
