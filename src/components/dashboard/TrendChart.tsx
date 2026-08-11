import { BarChart3 } from 'lucide-react';
import type { ChartDataPoint } from './types';

function EmptyBarChart() {
  return (
    <div className="flex h-[236px] items-center justify-center rounded-lg border border-dashed border-border bg-secondary/30 text-center">
      <div>
        <BarChart3 className="mx-auto h-7 w-7 text-muted-foreground" />
        <p className="mt-3 text-[13px] font-semibold text-foreground">No trend data yet</p>
        <p className="mt-1 max-w-[220px] text-[12px] text-muted-foreground">
          New and resolved reports will appear here as issue activity grows.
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
  const maxValue = Math.max(1, ...data.map((item) => item.opened + item.resolved));
  const hasData = data.some((item) => item.opened > 0 || item.resolved > 0);

  if (!hasData) {
    return <EmptyBarChart />;
  }

  return (
    <div className="h-[236px] rounded-lg border border-border bg-secondary/25 px-4 pb-4 pt-5">
      <div className="flex h-[172px] items-end gap-2 sm:gap-3">
        {data.map((item) => {
          const openedHeight = Math.max(8, (item.opened / maxValue) * 150);
          const resolvedHeight = Math.max(item.resolved > 0 ? 8 : 0, (item.resolved / maxValue) * 150);

          return (
            <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
              <div className="flex h-[150px] w-full items-end justify-center gap-1">
                <div
                  className="w-3 rounded-t-sm bg-sky-500/80 sm:w-4"
                  style={{ height: `${openedHeight}px` }}
                  title={`${item.opened} opened`}
                />
                <div
                  className="w-3 rounded-t-sm bg-emerald-500/85 sm:w-4"
                  style={{ height: `${resolvedHeight}px` }}
                  title={`${item.resolved} resolved`}
                />
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground">{item.label}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-3 text-[12px] text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
          Opened
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          Resolved
        </span>
      </div>
    </div>
  );
}
