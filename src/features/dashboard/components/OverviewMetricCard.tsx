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
  variant?: 'default' | 'mint';
}) {
  const Icon = metric.icon;

  const cardContent = (
    <Card
      variant={variant}
      className={cn(
        'group h-full py-0 transition-all duration-150',
        metric.href ? 'cursor-pointer hover:border-primary/35 hover:shadow-card-hover' : ''
      )}
    >
      <CardContent className="flex h-full flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p
                className={cn(
                  'text-[13px] font-medium',
                  variant === 'mint' ? 'text-secondary-foreground' : 'text-muted-foreground',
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
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
              variant === 'mint'
                ? 'border-[var(--surface-mint-border)]/50 bg-card/80'
                : cn('border-border/60', metric.bg ?? 'bg-secondary')
            )}
          >
            <Icon className={cn('h-4 w-4', metric.color)} aria-hidden="true" />
          </div>
        </div>

        <div className="mt-4">
          {isLoading ? (
            <div className="space-y-2">
              <div className="h-8 w-16 animate-pulse rounded bg-secondary" />
              <div className="h-3.5 w-28 animate-pulse rounded bg-secondary" />
            </div>
          ) : (
            <>
              <p className="text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground">
                {metric.value}
              </p>
              {metric.subtitle && (
                <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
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
      <Link href={metric.href} className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
