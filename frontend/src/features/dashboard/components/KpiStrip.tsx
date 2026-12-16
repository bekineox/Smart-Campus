'use client';

import Link from 'next/link';
import type { ComponentType, CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface KpiStripItem {
  label: string;
  value: string | number;
  subtitle?: string;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  icon?: ComponentType<{ className?: string; style?: CSSProperties }>;
  iconClassName?: string;
  href?: string;
  sparkline?: number[];
  sparklineColor?: string;
}

function MiniSparkline({
  values,
  color = 'var(--accent-signal)',
}: {
  values: number[];
  color?: string;
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const w = 56;
  const h = 20;

  const points = values
    .map((val, idx) => {
      const x = (idx / (values.length - 1)) * w;
      const y = h - 2 - ((val - min) / range) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function KpiStrip({
  items,
  isLoading = false,
  columnsClassName = 'sm:grid-cols-2 xl:grid-cols-4',
  className,
}: {
  items: KpiStripItem[];
  isLoading?: boolean;
  columnsClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mica-surface grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg sm:divide-y-0 sm:divide-x',
        columnsClassName,
        className
      )}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const inner = (
          <div className="flex h-full flex-col justify-between gap-2.5 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                {Icon && (
                  <Icon
                    className={cn('h-3.5 w-3.5 shrink-0 text-muted-foreground', item.iconClassName)}
                    aria-hidden="true"
                  />
                )}
                <span className="truncate text-[12px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                  {item.label}
                </span>
              </div>
              {item.href && (
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50 opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              )}
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                {isLoading ? (
                  <div className="h-7 w-16 animate-pulse rounded bg-muted" />
                ) : (
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-semibold leading-none tracking-tight tabular-nums text-foreground">
                      {item.value}
                    </span>
                    {item.delta && (
                      <span
                        className={cn(
                          'font-mono text-[11px] font-medium tabular-nums',
                          item.deltaTone === 'positive' && 'text-[var(--color-status-resolved-fg)]',
                          item.deltaTone === 'negative' && 'text-[var(--color-status-critical-fg)]',
                          (!item.deltaTone || item.deltaTone === 'neutral') && 'text-muted-foreground'
                        )}
                      >
                        {item.delta}
                      </span>
                    )}
                  </div>
                )}
                {item.subtitle && (
                  <p className="mt-1.5 truncate text-[11.5px] text-muted-foreground">
                    {isLoading ? 'Loading…' : item.subtitle}
                  </p>
                )}
              </div>

              {!isLoading && item.sparkline && item.sparkline.length >= 2 && (
                <MiniSparkline values={item.sparkline} color={item.sparklineColor} />
              )}
            </div>
          </div>
        );

        if (item.href) {
          return (
            <Link
              key={item.label}
              href={item.href}
              className="group block transition-colors duration-150 hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              {inner}
            </Link>
          );
        }

        return (
          <div key={item.label} className="group">
            {inner}
          </div>
        );
      })}
    </div>
  );
}
