import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import type { DashboardMetric } from './types';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

const clampPercent = (value: number) => Math.max(0, Math.min(100, value));

function RingProgress({
  progress,
  color,
}: {
  progress: number;
  color: string;
}) {
  const safeProgress = clampPercent(progress);

  return (
    <div
      className="relative flex h-18 w-18 shrink-0 items-center justify-center rounded-full"
      style={{
        background: `conic-gradient(${color || 'var(--accent-signal)'} ${safeProgress * 3.6}deg, var(--secondary) 0deg)`,
      }}
    >
      <div className="absolute h-[54px] w-[54px] rounded-full bg-card" />
      <div className="relative text-center">
        <div className="font-mono text-[15px] font-semibold leading-none tabular-nums text-foreground">
          {Math.round(safeProgress)}%
        </div>
        <div className="mt-0.5 font-mono text-[9.5px] uppercase tracking-wider text-muted-foreground">live</div>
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
  variant?: 'default' | 'mint' | 'featured';
}) {
  const Icon = metric.icon;

  const cardContent = (
    <Card
      className={cn(
        'min-h-[146px] h-full transition-[border-color,background-color] duration-150',
        metric.href ? 'cursor-pointer hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)]' : ''
      )}>
      <CardContent className="p-4 h-full">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-secondary/70">
              <Icon className="h-4 w-4" style={{ color: metric.color }} />
            </div>
            <p className="text-[12.5px] font-medium text-muted-foreground">{metric.label}</p>
          </div>
          <RingProgress progress={isLoading ? 0 : metric.progress} color={metric.color} />
        </div>
        <div className="mt-3.5 flex items-end gap-1">
          <span className="font-mono text-2xl font-semibold leading-none tabular-nums text-foreground">
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground inline" /> : metric.value}
          </span>
          <span className="pb-0.5 font-mono text-[11.5px] font-medium tabular-nums text-muted-foreground">
            /{metric.denominator}
          </span>
        </div>
        {metric.subtitle && (
          <p className="mt-1.5 text-[11.5px] leading-5 text-muted-foreground">{metric.subtitle}</p>
        )}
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
