"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalyticsStats } from "./types";
import { useRouter } from "next/navigation";

export function StatusDistribution({
  stats,
}: {
  stats: AnalyticsStats;
}) {
  const router = useRouter();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-bold">
          Issue Status Distribution
        </CardTitle>
        <CardDescription>
          Breakdown of reports across different lifecycle stages. Click
          a row to view issues.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {Object.entries(stats.byStatus).map(([status, count]: [string, any]) => {
          const percent = stats.total
            ? Math.round((count / stats.total) * 100)
            : 0;
          const statusColors: Record<string, string> = {
            REPORTED: "bg-blue-500",
            ASSIGNED: "bg-sky-500",
            IN_PROGRESS: "bg-amber-500",
            VERIFICATION: "bg-purple-500",
            RESOLVED: "bg-emerald-500",
            REJECTED: "bg-rose-500",
          };

          return (
            <div
              key={status}
              onClick={() => router.push(`/admin/issues?status=${status}`)}
              className="space-y-1 p-2 -mx-2 rounded-lg cursor-pointer hover:bg-secondary/40 transition-colors group"
            >
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="capitalize font-semibold text-foreground group-hover:text-primary transition-colors">
                  {status.replace("_", " ").toLowerCase()}
                </span>
                <span className="text-muted-foreground">
                  {count} ({percent}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  className={`h-full rounded-full ${statusColors[status] || "bg-slate-500"}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
