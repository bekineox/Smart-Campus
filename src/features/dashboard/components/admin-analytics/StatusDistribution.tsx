"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_CONFIG, type IssueStatus } from "@/lib/design-system";
import type { AnalyticsStats } from "./types";

const STATUS_BAR_COLORS: Record<string, string> = {
  REPORTED: "bg-primary",
  ASSIGNED: "bg-violet-600",
  IN_PROGRESS: "bg-amber-600",
  VERIFICATION: "bg-sky-600",
  RESOLVED: "bg-emerald-600",
  REJECTED: "bg-rose-600",
};

export function StatusDistribution({ stats }: { stats: AnalyticsStats }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[15px] font-semibold">Lifecycle Status Breakdown</CardTitle>
        <CardDescription className="text-[12px]">
          Current distribution across workflow stages. Select a stage to inspect issues.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {Object.entries(stats.byStatus).map(([status, rawCount]) => {
          const count = Number(rawCount) || 0;
          const percent = stats.total ? Math.round((count / stats.total) * 100) : 0;
          const config = STATUS_CONFIG[status as IssueStatus];

          return (
            <Link
              key={status}
              href={`/admin/issues?status=${status}`}
              className="group -mx-2 block space-y-1.5 rounded-md px-2 py-1.5 transition-colors hover:bg-secondary/50"
            >
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                  {config?.label ?? status.replace("_", " ")}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  <span className="font-semibold text-foreground">{count}</span> ({percent}%)
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className={`h-full rounded-full transition-all ${STATUS_BAR_COLORS[status] ?? "bg-primary"}`}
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
