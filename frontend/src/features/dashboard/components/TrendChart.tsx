'use client';

import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { ChartDataPoint } from './types';

function EmptyBarChart() {
  return (
    <div className="architectural-grid flex h-[232px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-center">
      <div>
        <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card">
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
        </div>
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
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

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

  const chartW = 560;
  const chartH = 148;
  const count = data.length;
  const getX = (idx: number) =>
    count <= 1 ? chartW / 2 : (idx / (count - 1)) * (chartW - 24) + 12;
  const getY = (val: number) =>
    chartH - 6 - (val / maxSeriesValue) * (chartH - 16);

  const openedPoints = data.map((d, i) => `${getX(i).toFixed(1)},${getY(d.opened).toFixed(1)}`).join(' ');
  const resolvedPoints = data.map((d, i) => `${getX(i).toFixed(1)},${getY(d.resolved).toFixed(1)}`).join(' ');

  const openedArea = count > 1
    ? `M ${getX(0).toFixed(1)},${chartH} L ${data
        .map((d, i) => `${getX(i).toFixed(1)},${getY(d.opened).toFixed(1)}`)
        .join(' L ')} L ${getX(count - 1).toFixed(1)},${chartH} Z`
    : '';

  const resolvedArea = count > 1
    ? `M ${getX(0).toFixed(1)},${chartH} L ${data
        .map((d, i) => `${getX(i).toFixed(1)},${getY(d.resolved).toFixed(1)}`)
        .join(' L ')} L ${getX(count - 1).toFixed(1)},${chartH} Z`
    : '';

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="rounded-lg border border-border bg-muted/20 px-4 pt-4 pb-3">
      <div className="relative flex gap-3">
        <div className="flex h-[156px] flex-col justify-between pb-4 text-right font-mono text-[10px] font-medium tabular-nums text-muted-foreground">
          <span>{maxSeriesValue}</span>
          <span>{midTick}</span>
          <span>0</span>
        </div>

        <div className="relative flex-1">
          {/* Hairline horizontal grid */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-5 flex flex-col justify-between">
            <div className="border-t border-dashed border-border/80" />
            <div className="border-t border-dashed border-border/80" />
            <div className="border-t border-border" />
          </div>

          {/* Acrylic Hover Tooltip */}
          {activePoint && hoveredIdx !== null && (
            <div
              className="acrylic-surface pointer-events-none absolute top-0 z-20 -translate-x-1/2 rounded-md px-2.5 py-1.5 font-mono text-[11px]"
              style={{
                left: `${count <= 1 ? 50 : (hoveredIdx / (count - 1)) * 90 + 5}%`,
              }}
            >
              <div className="font-semibold text-foreground">{activePoint.label}</div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[var(--accent-signal-foreground)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-signal)]" />
                  {activePoint.opened}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--color-status-resolved-fg)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  {activePoint.resolved}
                </span>
              </div>
            </div>
          )}

          {/* Crisp 1.5px stroke SVG telemetry chart */}
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            preserveAspectRatio="none"
            className="relative z-10 h-[148px] w-full overflow-visible"
            aria-label="Monthly opened and resolved issue telemetry"
          >
            <defs>
              <linearGradient id="trend-opened-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-signal)" stopOpacity="0.20" />
                <stop offset="100%" stopColor="var(--accent-signal)" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="trend-resolved-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {openedArea && <path d={openedArea} fill="url(#trend-opened-fill)" />}
            {resolvedArea && <path d={resolvedArea} fill="url(#trend-resolved-fill)" />}

            {count > 1 && (
              <>
                <polyline
                  fill="none"
                  stroke="var(--accent-signal)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={openedPoints}
                />
                <polyline
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={resolvedPoints}
                />
              </>
            )}

            {data.map((item, idx) => {
              const x = getX(idx);
              const yOpen = getY(item.opened);
              const yRes = getY(item.resolved);
              const isHovered = hoveredIdx === idx;
              return (
                <g key={item.label}>
                  {isHovered && (
                    <line
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={chartH}
                      stroke="var(--border-hover)"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={yOpen}
                    r={isHovered ? 4 : 2.5}
                    className="fill-[var(--accent-signal)] stroke-card transition-all"
                    strokeWidth="1.5"
                  >
                    <title>{`${item.label}: ${item.opened} opened`}</title>
                  </circle>
                  <circle
                    cx={x}
                    cy={yRes}
                    r={isHovered ? 4 : 2.5}
                    className="fill-emerald-600 stroke-card transition-all dark:fill-emerald-400"
                    strokeWidth="1.5"
                  >
                    <title>{`${item.label}: ${item.resolved} resolved`}</title>
                  </circle>
                  {/* Wide invisible hit target */}
                  <rect
                    x={Math.max(0, x - chartW / (count * 2))}
                    y={0}
                    width={chartW / count}
                    height={chartH}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                </g>
              );
            })}
          </svg>

          {/* X-axis month labels */}
          <div className="mt-1.5 flex items-center justify-between px-1 font-mono text-[10.5px] text-muted-foreground">
            {data.map((item) => (
              <span key={item.label} className="truncate">
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11.5px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-signal)]" />
            <span>Opened</span>
            <span className="font-mono font-semibold tabular-nums text-foreground">{totalOpened}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5">
            <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            <span>Resolved</span>
            <span className="font-mono font-semibold tabular-nums text-foreground">{totalResolved}</span>
          </span>
        </div>
        <span className="font-mono text-[10.5px] text-muted-foreground">Monthly campus telemetry</span>
      </div>
    </div>
  );
}
