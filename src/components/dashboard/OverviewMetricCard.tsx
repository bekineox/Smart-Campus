import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { DashboardMetric } from './types';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';

export function OverviewMetricCard({
  metric,
  isLoading,
}: {
  metric: DashboardMetric;
  isLoading?: boolean;
}) {
  const Icon = metric.icon;
  const Wrapper = metric.href ? Link : 'div';

  return (
    <Card className={cn("group flex flex-col justify-between transition-all p-0", metric.href && "cursor-pointer hover:border-primary/25 hover:shadow-md")}>
      <Wrapper
        href={metric.href ?? '#'}
        className="block p-5 h-full w-full outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
      >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className={cn("text-[13px] font-semibold text-muted-foreground", metric.href && "group-hover:text-primary transition-colors")}>
            {metric.label}
          </p>
          {metric.subtitle && (
            <p className="text-[12px] text-muted-foreground mt-1 line-clamp-1">{metric.subtitle}</p>
          )}
        </div>
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", metric.bg ?? "bg-background ring-1 ring-border")}>
          <Icon className={cn("h-4 w-4", metric.color)} />
        </div>
      </div>
      <div>
        <p className={cn("text-3xl font-bold text-foreground", metric.href && "group-hover:text-primary transition-colors")}>
          {isLoading ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /> : metric.value}
        </p>
        {metric.href && (
          <div className="mt-1 flex items-center justify-end">
            <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        )}
      </div>
      </Wrapper>
    </Card>
  );
}
