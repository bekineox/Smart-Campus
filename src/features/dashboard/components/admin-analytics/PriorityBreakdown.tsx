"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PriorityBadge } from "@/components/ui/priority-badge";
import type { AnalyticsStats } from "./types";

const PRIORITY_BAR_COLORS: Record<string, string> = {
  CRITICAL: "bg-rose-600",
  HIGH: "bg-orange-500",
  MEDIUM: "bg-amber-500",
  LOW: "bg-[var(--surface-mint-border)] dark:bg-[#8EB69B]",
};

export function PriorityBreakdown({ stats }: { stats: AnalyticsStats }) {
  const ordered = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((key) => [
    key,
    Number(stats.byPriority[key] ?? 0),
  ] as const);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[15px] font-semibold">Priority Breakdown</CardTitle>
        <CardDescription className="text-[12px]">
          Reports grouped by urgency level. Select a tier to filter the queue.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {ordered.map(([priority, count]) => {
          const percent = stats.total ? Math.round((count / stats.total) * 100) : 0;

          return (
            <Link
              key={priority}
              href={`/admin/issues?priority=${priority}`}
              className="group -mx-2 block space-y-1.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-[var(--surface-mint)]/45"
            >
              <div className="flex items-center justify-between gap-2">
                <PriorityBadge priority={priority} />
                <span className="text-[12.5px] tabular-nums text-muted-foreground">
                  <span className="font-semibold text-foreground">{count}</span> ({percent}%)
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className={`h-full rounded-full transition-all ${PRIORITY_BAR_COLORS[priority] ?? "bg-primary"}`}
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
