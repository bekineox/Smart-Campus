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
        'group h-full py-0 transition-[border-color,background-color] duration-150',
        isFeatured && 'border-[var(--accent-signal)]/25',
        metric.href ? 'cursor-pointer hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]' : ''
      )}
    >
      <CardContent className="flex h-full flex-col justify-between p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p
                className={cn(
                  'text-[12px] font-medium text-muted-foreground',
                  metric.href && 'group-hover:text-foreground transition-colors'
                )}
              >
                {metric.label}
              </p>
              {metric.href && (
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-muted-foreground/60 opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              )}
            </div>
          </div>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-secondary/70">
            <Icon className={cn('h-3.5 w-3.5', isFeatured ? 'text-[var(--accent-signal)]' : metric.color)} aria-hidden="true" />
          </div>
        </div>

        <div className="mt-3">
          {isLoading ? (
            <div className="space-y-2">
              <div className="h-7 w-16 animate-pulse rounded bg-muted" />
              <div className="h-3 w-28 animate-pulse rounded bg-muted" />
            </div>
          ) : (
            <>
              <p className="font-mono text-[26px] font-semibold leading-none tracking-tight tabular-nums text-foreground">
                {metric.value}
              </p>
              {metric.subtitle && (
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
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
