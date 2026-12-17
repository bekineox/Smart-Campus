'use client';

import { cn } from '@/lib/utils';
import { MapPin } from 'lucide-react';
import type { AffectedBreakdownItem } from '@/shared';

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
          'rounded-lg border border-dashed border-border bg-secondary/30 p-5 text-center',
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
        'rounded-lg border border-border bg-card p-5 shadow-[inset_0_1px_0_var(--specular-edge)]',
        className
      )}
    >
      <h3 className="mb-4 text-[16px] font-bold text-foreground">Affected Areas</h3>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <div
            key={`${item.building}-${item.floor ?? 'none'}`}
            className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-[13px] font-medium text-primary"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{item.label}</span>
            <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[12px] font-bold text-primary">
              {item.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
