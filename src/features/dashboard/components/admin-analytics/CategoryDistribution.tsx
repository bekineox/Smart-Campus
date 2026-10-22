"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalyticsStats } from "./types";
import { useRouter } from "next/navigation";

export function CategoryDistribution({
  stats,
}: {
  stats: AnalyticsStats;
}) {
  const router = useRouter();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-bold">
          Category Incident Share
        </CardTitle>
        <CardDescription>
          Incident volumes categorized by facility types. Click a row to
          view issues.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {Object.entries(stats.byCategory).map(([category, count]: [string, any]) => {
          const percent = stats.total
            ? Math.round((count / stats.total) * 100)
            : 0;

          return (
            <div
              key={category}
              onClick={() =>
                router.push(
                  `/admin/issues?category=${category.toLowerCase()}`,
                )
              }
              className="space-y-1 p-2 -mx-2 rounded-lg cursor-pointer hover:bg-secondary/40 transition-colors group"
            >
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="capitalize font-semibold text-foreground group-hover:text-primary transition-colors">
                  {category.toLowerCase()}
                </span>
                <span className="text-muted-foreground">
                  {count} ({percent}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary"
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
