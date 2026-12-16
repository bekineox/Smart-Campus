'use client';

import { ArrowUpRight, Building2 } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import type { DepartmentPerformanceItem } from './types';

interface DepartmentWorkloadStats {
  total: number;
  resolved: number;
  active: number;
}

export function DepartmentWorkloadWidget({
  departmentRows,
  departmentPerformance,
  isLoading,
}: {
  departmentRows?: [string, DepartmentWorkloadStats][];
  departmentPerformance?: DepartmentPerformanceItem[];
  isLoading?: boolean;
}) {
  const items: DepartmentPerformanceItem[] =
    departmentPerformance && departmentPerformance.length > 0
      ? departmentPerformance
      : (departmentRows ?? []).map(([name, stats]) => ({
          id: null,
          name,
          total: stats.total,
          active: stats.active,
          resolved: stats.resolved,
          resolutionRate: stats.total ? Math.round((stats.resolved / stats.total) * 100) : 0,
        }));

  return (
    <Card className="py-0">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5">
        <div>
          <h2 className="text-[14px] font-semibold tracking-tight text-foreground">Department Performance</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Resolution rate and active backlog across operational units
          </p>
        </div>
        <Building2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </div>

      <CardContent className="p-4">
        {isLoading ? (
          <div className="space-y-3.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-2">
                <div className="flex justify-between">
                  <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
                  <div className="h-3.5 w-16 animate-pulse rounded bg-muted" />
                </div>
                <div className="h-1.5 w-full animate-pulse rounded-full bg-muted" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="architectural-grid rounded-lg border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
            <p className="text-[13px] font-semibold text-foreground">No department activity yet</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Routed issues and department resolution rates will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((dept) => {
              const href = dept.id
                ? `/admin/departments/${dept.id}`
                : dept.name === 'Unassigned'
                  ? '/admin/assignments'
                  : '/admin/issues';

              return (
                <Link
                  key={dept.id ?? dept.name}
                  href={href}
                  className="group -mx-2 block rounded-md px-2 py-2.5 first:pt-1 last:pb-1 transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <p className="truncate text-[13px] font-semibold text-foreground transition-colors group-hover:text-[var(--accent-signal-foreground)]">
                        {dept.name}
                      </p>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                    <div className="flex shrink-0 items-center gap-3 font-mono text-[11.5px] tabular-nums">
                      <span className="text-muted-foreground">{dept.active} open</span>
                      <span className="font-semibold text-foreground">
                        {dept.resolved}/{dept.total} ({dept.resolutionRate}%)
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-[var(--accent-signal)] transition-all"
                      style={{ width: `${dept.resolutionRate}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
