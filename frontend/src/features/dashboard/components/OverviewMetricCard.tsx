import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { DashboardMetric } from './types';
import { cn } from '@/lib/utils';

export function OverviewMetricCard({
  metric,
  isLoading,
  variant = 'default',
}: {
  metric: DashboardMetric;
  isLoading?: boolean;
  variant?: 'default' | 'mint' | 'featured';
}) {
  const Icon = metric.icon;
  const isFeatured = variant === 'featured' || variant === 'mint';

  const cardContent = (
    <Card
      className={cn(
        'group h-full py-0 transition-all duration-150',
        isFeatured && 'hero-kpi-card',
        metric.href
          ? isFeatured
            ? 'cursor-pointer hover:opacity-95'
            : 'cursor-pointer hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]'
          : ''
      )}
    >
      <CardContent className="flex h-full flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p
                className={cn(
                  'text-[12.5px] font-medium transition-colors',
                  isFeatured
                    ? 'opacity-75'
                    : 'text-muted-foreground group-hover:text-foreground'
                )}
              >
                {metric.label}
              </p>
              {metric.href && (
                <ArrowUpRight
                  className={cn(
                    'h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100',
                    isFeatured ? 'text-current/70' : 'text-muted-foreground/60'
                  )}
                  aria-hidden="true"
                />
              )}
            </div>
          </div>
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
              isFeatured ? 'bg-white/10 dark:bg-black/10' : 'bg-secondary'
            )}
          >
            <Icon className={cn('h-4 w-4', isFeatured ? 'text-current' : metric.color)} aria-hidden="true" />
          </div>
        </div>

        <div className="mt-4">
          {isLoading ? (
            <div className="space-y-2">
              <div className={cn('h-8 w-16 animate-pulse rounded-lg', isFeatured ? 'bg-current/15' : 'bg-muted')} />
              <div className={cn('h-3 w-28 animate-pulse rounded', isFeatured ? 'bg-current/15' : 'bg-muted')} />
            </div>
          ) : (
            <>
              <p className="text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                {metric.value}
              </p>
              {metric.subtitle && (
                <p className={cn('mt-2 text-[12px] leading-relaxed', isFeatured ? 'opacity-65' : 'text-muted-foreground')}>
                  {metric.subtitle}
                </p>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );

  if (metric.href) {
    return (
      <Link href={metric.href} className="block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
