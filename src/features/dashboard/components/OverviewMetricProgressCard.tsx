import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import type { DashboardMetric } from './types';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

const clampPercent = (value: number) => Math.max(0, Math.min(100, value));

function RingProgress({ progress, color }: { progress: number; color: string }) {
  const safeProgress = clampPercent(progress);

  return (
    <div
      className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full"
      style={{
        background: `conic-gradient(${color} ${safeProgress * 3.6}deg, rgba(148, 163, 184, 0.22) 0deg)`,
      }}
    >
      <div className="absolute h-[58px] w-[58px] rounded-full bg-card" />
      <div className="relative text-center">
        <div className="text-[18px] font-bold leading-none text-foreground">{Math.round(safeProgress)}%</div>
        <div className="mt-1 text-[10px] font-semibold text-muted-foreground">live</div>
      </div>
    </div>
  );
}

export type ProgressMetric = DashboardMetric & {
  denominator: string | number;
  progress: number;
};

export function OverviewMetricProgressCard({
  metric,
  isLoading,
}: {
  metric: ProgressMetric;
  isLoading?: boolean;
}) {
  const Icon = metric.icon;

  const cardContent = (
    <Card
      className={cn(
        'min-h-[154px] shadow-sm transition-all h-full',
        metric.bg,
        metric.href ? 'cursor-pointer hover:shadow-md hover:border-primary/20 duration-300' : ''
      )}>
      <CardContent className="p-5 h-full">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-background/70 ring-1 ring-border">
            <Icon className="h-4 w-4" style={{ color: metric.color }} />
          </div>
          <p className="text-[13px] font-semibold text-foreground">{metric.label}</p>
        </div>
        <RingProgress progress={isLoading ? 0 : metric.progress} color={metric.color} />
      </div>
      <div className="mt-4 flex items-end gap-1">
        <span className="text-3xl font-bold leading-none text-foreground">
          {isLoading ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground inline" /> : metric.value}
        </span>
        <span className="pb-1 text-[12px] font-semibold text-muted-foreground">/{metric.denominator}</span>
      </div>
      {metric.subtitle && (
        <p className="mt-2 text-[12px] leading-5 text-muted-foreground">{metric.subtitle}</p>
      )}
    </CardContent>
    </Card>
  );

  if (metric.href) {
    return (
      <Link href={metric.href} className="block h-full">
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}
