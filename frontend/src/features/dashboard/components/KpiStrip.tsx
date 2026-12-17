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
      className="hidden shrink-0 overflow-visible sm:block"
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
  mobileLimit = 4,
  className,
}: {
  items: KpiStripItem[];
  isLoading?: boolean;
  columnsClassName?: string;
  /**
   * Maximum number of KPI cards shown on mobile (<768px). Extra cards render
   * from `md` upward so the mobile dashboard stays scannable.
   */
  mobileLimit?: number;
  className?: string;
}) {
  const mobileVisibleCount = Math.min(items.length, mobileLimit);
  const hasOddMobileCount = mobileVisibleCount % 2 === 1;

  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border shadow-[inset_0_1px_0_var(--specular-edge)]',
        columnsClassName,
        className
      )}
    >
      {items.map((item, index) => {
        const Icon = item.icon;
        const hideOnMobile = index >= mobileLimit;
        const spanFullMobile = hasOddMobileCount && index === mobileVisibleCount - 1;
        const inner = (
          <div className="flex h-full flex-col justify-between gap-1.5 p-3 sm:gap-2.5 sm:p-4">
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
                  className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground/50 opacity-0 transition-opacity group-hover:opacity-100 sm:block"
                  aria-hidden="true"
                />
              )}
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                {isLoading ? (
                  <div className="h-7 w-12 animate-pulse rounded bg-muted sm:w-16" />
                ) : (
                  <div className="flex items-baseline gap-1.5 sm:gap-2">
                    <span className="font-mono text-xl font-semibold leading-none tracking-tight tabular-nums text-foreground sm:text-2xl">
                      {item.value}
                    </span>
                    {item.delta && (
                      <span
                        className={cn(
                          'font-mono text-[12px] font-medium tabular-nums',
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
                  <p className="mt-1 truncate text-[12px] text-muted-foreground sm:mt-1.5">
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

        return (
          <div
            key={item.label}
            data-mobile-hidden={hideOnMobile ? 'true' : undefined}
            className={cn(
              'min-w-0 bg-card',
              hideOnMobile && 'max-md:hidden',
              spanFullMobile && 'max-md:col-span-2'
            )}
          >
            {item.href ? (
              <Link
                href={item.href}
                className="group block h-full transition-colors duration-150 hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {inner}
              </Link>
            ) : (
              <div className="group h-full">{inner}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
