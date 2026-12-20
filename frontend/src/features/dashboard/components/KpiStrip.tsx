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
  color = 'currentColor',
  isHero = false,
}: {
  values: number[];
  color?: string;
  isHero?: boolean;
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const w = 56;
  const h = 22;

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
        stroke={isHero ? 'currentColor' : color}
        strokeOpacity={isHero ? 0.6 : 0.8}
        strokeWidth="1.75"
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
        'grid grid-cols-2 gap-3 sm:gap-4',
        columnsClassName,
        className
      )}
    >
      {items.map((item, index) => {
        const Icon = item.icon;
        const isHero = index === 0;
        const hideOnMobile = index >= mobileLimit;
        const spanFullMobile = hasOddMobileCount && index === mobileVisibleCount - 1;

        const inner = (
          <div className="flex h-full flex-col justify-between gap-4 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                {Icon && (
                  <Icon
                    className={cn(
                      'h-3.5 w-3.5 shrink-0',
                      isHero ? 'opacity-70' : 'text-muted-foreground',
                      !isHero && item.iconClassName
                    )}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    'truncate text-[12.5px] font-medium transition-colors',
                    isHero
                      ? 'opacity-75'
                      : 'text-muted-foreground group-hover:text-foreground'
                  )}
                >
                  {item.label}
                </span>
              </div>
              {item.href && (
                <ArrowUpRight
                  className={cn(
                    'hidden h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 sm:block',
                    isHero ? 'text-current/70' : 'text-muted-foreground'
                  )}
                  aria-hidden="true"
                />
              )}
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                {isLoading ? (
                  <div
                    className={cn(
                      'h-8 w-16 animate-pulse rounded-lg sm:w-20',
                      isHero ? 'bg-current/15' : 'bg-muted'
                    )}
                  />
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[32px]">
                      {item.value}
                    </span>
                    {item.delta && (
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums leading-none',
                          isHero
                            ? 'bg-[var(--hero-card-pill-bg)] text-[var(--hero-card-pill-fg)]'
                            : item.deltaTone === 'positive'
                              ? 'bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]'
                              : item.deltaTone === 'negative'
                                ? 'bg-[var(--color-status-critical)] text-[var(--color-status-critical-fg)]'
                                : 'bg-secondary text-muted-foreground'
                        )}
                      >
                        {item.delta}
                      </span>
                    )}
                  </div>
                )}
                {item.subtitle && (
                  <p
                    className={cn(
                      'mt-2 truncate text-[12px]',
                      isHero ? 'opacity-65' : 'text-muted-foreground'
                    )}
                  >
                    {isLoading ? 'Loading…' : item.subtitle}
                  </p>
                )}
              </div>

              {!isLoading && item.sparkline && item.sparkline.length >= 2 && (
                <MiniSparkline
                  values={item.sparkline}
                  color={item.sparklineColor ?? 'var(--foreground)'}
                  isHero={isHero}
                />
              )}
            </div>
          </div>
        );

        return (
          <div
            key={item.label}
            data-mobile-hidden={hideOnMobile ? 'true' : undefined}
            className={cn(
              'min-w-0 overflow-hidden rounded-[22px] transition-all duration-150',
              isHero
                ? 'hero-kpi-card'
                : 'elevation-primary text-card-foreground',
              hideOnMobile && 'max-md:hidden',
              spanFullMobile && 'max-md:col-span-2'
            )}
          >
            {item.href ? (
              <Link
                href={item.href}
                className={cn(
                  'group block h-full rounded-[22px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  isHero
                    ? 'hover:bg-white/[0.04] dark:hover:bg-black/[0.04]'
                    : 'hover:bg-[var(--surface-hover)]'
                )}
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
