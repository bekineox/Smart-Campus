import { BarChart3 } from 'lucide-react';
import type { ChartDataPoint } from './types';

function EmptyBarChart() {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed border-border bg-secondary/20 text-center">
      <div>
        <BarChart3 className="mx-auto h-6 w-6 text-muted-foreground" />
        <p className="mt-2.5 text-[13px] font-semibold text-foreground">No trend data yet</p>
        <p className="mt-1 max-w-[240px] text-[12px] text-muted-foreground">
          Monthly opened and resolved issue volume will appear here as activity grows.
        </p>
      </div>
    </div>
  );
}

export function TrendChart({
  data,
}: {
  data: ChartDataPoint[];
}) {
  const maxSeriesValue = Math.max(
    1,
    ...data.flatMap((item) => [item.opened, item.resolved])
  );
  const hasData = data.some((item) => item.opened > 0 || item.resolved > 0);
  const totalOpened = data.reduce((sum, item) => sum + item.opened, 0);
  const totalResolved = data.reduce((sum, item) => sum + item.resolved, 0);
  const midTick = Math.ceil(maxSeriesValue / 2);

  if (!hasData) {
    return <EmptyBarChart />;
  }

  return (
    <div className="rounded-xl border border-border/80 bg-secondary/20 px-4 pb-3.5 pt-4">
      <div className="relative flex gap-3">
        <div className="flex h-[168px] flex-col justify-between pb-6 text-right text-[10px] font-medium tabular-nums text-muted-foreground">
          <span>{maxSeriesValue}</span>
          <span>{midTick}</span>
          <span>0</span>
        </div>

        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            <div className="border-t border-dashed border-border/80" />
            <div className="border-t border-dashed border-border/80" />
            <div className="border-t border-border/90" />
          </div>

          <div className="relative z-10 flex h-[168px] items-end gap-1.5 sm:gap-3">
            {data.map((item) => {
              const openedHeight = item.opened > 0 ? Math.max(6, (item.opened / maxSeriesValue) * 140) : 0;
              const resolvedHeight = item.resolved > 0 ? Math.max(6, (item.resolved / maxSeriesValue) * 140) : 0;

              return (
                <div key={item.label} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <div className="flex h-[144px] w-full items-end justify-center gap-1">
                    <div
                      className="w-2.5 rounded-t-[4px] bg-primary transition-opacity group-hover:opacity-90 sm:w-3.5"
                      style={{ height: `${openedHeight}px` }}
                      title={`${item.label}: ${item.opened} opened`}
                    />
                    <div
                      className="w-2.5 rounded-t-[4px] bg-teal-600 dark:bg-[#7FE0C7] transition-opacity group-hover:opacity-90 sm:w-3.5"
                      style={{ height: `${resolvedHeight}px` }}
                      title={`${item.label}: ${item.resolved} resolved`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-muted-foreground">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-[12px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-2.5 py-0.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-primary" />
            <span>Opened</span>
            <span className="font-semibold tabular-nums text-foreground">{totalOpened}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-2.5 py-0.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-teal-600 dark:bg-[#7FE0C7]" />
            <span>Resolved</span>
            <span className="font-semibold tabular-nums text-foreground">{totalResolved}</span>
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground">Monthly campus throughput</span>
      </div>
    </div>
  );
}
