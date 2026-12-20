'use client';

import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChartDataPoint } from './types';

function EmptyBarChart() {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-[18px] border border-dashed border-border bg-secondary/40 text-center">
      <div>
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-xs">
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
        </div>
        <p className="mt-3 text-[13.5px] font-semibold text-foreground">No trend data yet</p>
        <p className="mt-1 max-w-[240px] text-[12px] text-muted-foreground">
          Monthly opened and resolved issue volume will appear here as activity grows.
        </p>
      </div>
    </div>
  );
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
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
  const chartH = 164;
  const count = data.length;
  const getX = (idx: number) =>
    count <= 1 ? chartW / 2 : (idx / (count - 1)) * (chartW - 24) + 12;
  const getY = (val: number) =>
    chartH - 8 - (val / maxSeriesValue) * (chartH - 22);

  const openedCoords = data.map((d, i) => ({ x: getX(i), y: getY(d.opened) }));
  const resolvedCoords = data.map((d, i) => ({ x: getX(i), y: getY(d.resolved) }));

  const openedCurve = buildSmoothPath(openedCoords);
  const resolvedCurve = buildSmoothPath(resolvedCoords);

  const openedArea =
    count > 1
      ? `${openedCurve} L ${getX(count - 1).toFixed(1)},${chartH} L ${getX(0).toFixed(1)},${chartH} Z`
      : '';

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const highlightedBarIdx = hoveredIdx !== null ? hoveredIdx : count - 1;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.65fr_1fr]">
      {/* Left: Clean Monochrome Smooth Area + Dashed Comparison Curve */}
      <div className="flex flex-col justify-between rounded-[18px] bg-secondary/45 px-4 pt-4 pb-3.5 sm:px-5">
        <div className="relative flex gap-3">
          <div className="flex h-[170px] flex-col justify-between pb-5 text-right text-[11.5px] font-medium tabular-nums text-muted-foreground">
            <span>{maxSeriesValue}</span>
            <span>{midTick}</span>
            <span>0</span>
          </div>

          <div className="relative flex-1">
            {/* Subtle horizontal reference lines */}
            <div className="pointer-events-none absolute inset-x-0 top-1 bottom-5 flex flex-col justify-between">
              <div className="border-t border-border/80" />
              <div className="border-t border-dashed border-border/70" />
              <div className="border-t border-border" />
            </div>

            {/* Floating dark pill tooltip */}
            {activePoint && hoveredIdx !== null && (
              <div
                className="pointer-events-none absolute -top-1 z-20 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-[11.5px] font-medium text-primary-foreground shadow-md"
                style={{
                  left: `${count <= 1 ? 50 : (hoveredIdx / (count - 1)) * 88 + 6}%`,
                }}
              >
                <span className="font-semibold">{activePoint.label}</span>
                <span className="mx-1.5 opacity-45">·</span>
                <span className="tabular-nums">{activePoint.opened} open</span>
                <span className="mx-1 opacity-45">/</span>
                <span className="tabular-nums opacity-85">{activePoint.resolved} resolved</span>
              </div>
            )}

            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              preserveAspectRatio="none"
              className="relative z-10 h-[164px] w-full overflow-visible"
              aria-label="Monthly opened and resolved issue telemetry"
            >
              <defs>
                <linearGradient id="trend-ink-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.11" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {openedArea && (
                <path d={openedArea} fill="url(#trend-ink-fill)" className="text-foreground" />
              )}

              {count > 1 && (
                <>
                  <path
                    d={openedCurve}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-foreground"
                  />
                  <path
                    d={resolvedCurve}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-muted-foreground"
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
                        stroke="currentColor"
                        strokeOpacity="0.18"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                        className="text-foreground"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={yOpen}
                      r={isHovered ? 4.5 : 2.25}
                      className={cn(
                        'fill-foreground stroke-card transition-all',
                        !isHovered && 'opacity-0 sm:opacity-100'
                      )}
                      strokeWidth="1.5"
                    >
                      <title>{`${item.label}: ${item.opened} opened`}</title>
                    </circle>
                    <circle
                      cx={x}
                      cy={yRes}
                      r={isHovered ? 4 : 2}
                      className={cn(
                        'fill-muted-foreground stroke-card transition-all',
                        !isHovered && 'opacity-0 sm:opacity-100'
                      )}
                      strokeWidth="1.5"
                    >
                      <title>{`${item.label}: ${item.resolved} resolved`}</title>
                    </circle>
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

            <div className="mt-1.5 flex items-center justify-between px-1 text-[11.5px] font-medium text-muted-foreground">
              {data.map((item) => (
                <span key={item.label} className="truncate">
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-[12px] text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 shadow-xs">
              <span className="h-0.5 w-3 rounded-full bg-foreground" />
              <span>Opened</span>
              <span className="font-semibold tabular-nums text-foreground">{totalOpened}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 shadow-xs">
              <span className="h-0 w-3 border-t-2 border-dashed border-muted-foreground" />
              <span>Resolved</span>
              <span className="font-semibold tabular-nums text-foreground">{totalResolved}</span>
            </span>
          </div>
          <span className="text-[11.5px] text-muted-foreground">
            Solid: opened · dashed: resolved
          </span>
        </div>
      </div>

      {/* Right: Companion Monochrome Rounded Bar Breakdown ("By period") */}
      <div className="flex flex-col justify-between rounded-[18px] bg-secondary/45 px-4 pt-4 pb-3.5 sm:px-5">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[13px] font-semibold text-foreground">By period</p>
            <p className="text-[11.5px] text-muted-foreground">Hover a bar to inspect volume</p>
          </div>
          {activePoint && (
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-primary-foreground">
              {activePoint.opened}
            </span>
          )}
        </div>

        <div className="flex h-[164px] items-end justify-between gap-2 px-1">
          {data.map((item, idx) => {
            const pct = Math.max(8, Math.round((item.opened / maxSeriesValue) * 100));
            const isHighlighted = idx === highlightedBarIdx;
            return (
              <div
                key={`bar-${item.label}`}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className={cn(
                      'w-full max-w-[26px] rounded-t-full transition-all duration-200',
                      isHighlighted
                        ? 'bg-primary'
                        : 'bg-foreground/35 hover:bg-foreground/55'
                    )}
                    style={{ height: `${item.opened > 0 ? pct : 4}%` }}
                    title={`${item.label}: ${item.opened} opened`}
                  />
                </div>
                <span
                  className={cn(
                    'w-full truncate text-center text-[11px] font-medium',
                    isHighlighted ? 'text-foreground font-semibold' : 'text-muted-foreground'
                  )}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-3.5 border-t border-border/70 pt-3 text-[11.5px] text-muted-foreground">
          Peak period highlighted · latest bar active
        </div>
      </div>
    </div>
  );
}
