"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useIssueCategories } from "@/features/issues/hooks/use-issue-categories";
import type { AnalyticsStats } from "./types";

export function CategoryDistribution({ stats }: { stats: AnalyticsStats }) {
  const { allCategories, getCategoryLabel } = useIssueCategories();
  const mergedCounts: Record<string, number> = {};
  for (const cat of allCategories) {
    mergedCounts[cat.value] = 0;
  }
  for (const [key, val] of Object.entries(stats.byCategory ?? {})) {
    mergedCounts[key] = Number(val) || 0;
  }
  const entries = Object.entries(mergedCounts).sort(([, a], [, b]) => Number(b) - Number(a));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Category Distribution</CardTitle>
        <CardDescription className="text-[12px]">
          Incident share across facility domains. Select any category to filter reports.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {entries.map(([category, rawCount]) => {
          const count = Number(rawCount) || 0;
          const percent = stats.total ? Math.round((count / stats.total) * 100) : 0;

          return (
            <Link
              key={category}
              href={`/admin/issues?category=${category}`}
              className="group -mx-2 block space-y-1.5 rounded-md px-2 py-1.5 transition-colors hover:bg-[var(--surface-hover)]"
            >
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-foreground transition-colors group-hover:text-[var(--accent-signal-foreground)]">
                  {getCategoryLabel(category)}
                </span>
                <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                  <span className="font-semibold text-foreground">{count}</span> ({percent}%)
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-[var(--accent-signal)] transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
