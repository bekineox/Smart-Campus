"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AnalyticsStats } from "./types";

const CATEGORY_LABELS: Record<string, string> = {
  DORMITORY: "Dormitory",
  WATER: "Water & Plumbing",
  ELECTRICITY: "Electricity",
  CLASSROOM: "Classroom",
  CAFETERIA: "Cafeteria",
  ENVIRONMENT: "Environment & Grounds",
  SECURITY: "Campus Security",
};

export function CategoryDistribution({ stats }: { stats: AnalyticsStats }) {
  const entries = Object.entries(stats.byCategory).sort(([, a], [, b]) => Number(b) - Number(a));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[15px] font-semibold">Category Distribution</CardTitle>
        <CardDescription className="text-[12px]">
          Incident share across facility domains. Select any category to filter reports.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {entries.map(([category, rawCount]) => {
          const count = Number(rawCount) || 0;
          const percent = stats.total ? Math.round((count / stats.total) * 100) : 0;

          return (
            <Link
              key={category}
              href={`/admin/issues?category=${category}`}
              className="group -mx-2 block space-y-1.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-[var(--surface-mint)]/45"
            >
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                  {CATEGORY_LABELS[category] ?? category}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  <span className="font-semibold text-foreground">{count}</span> ({percent}%)
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all"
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
