"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalyticsStats } from "./types";
import { useRouter } from "next/navigation";

export function PriorityBreakdown({
  stats,
}: {
  stats: AnalyticsStats;
}) {
  const router = useRouter();
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-base font-bold">
          Report Priority Breakdown
        </CardTitle>
        <CardDescription>
          Auditing reports grouped by critical impact priority levels.
          Click a circle to view issues.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-around flex-wrap gap-6 py-6">
        {Object.entries(stats.byPriority).map(([priority, count]: [string, any]) => {
          const percent = stats.total
            ? Math.round((count / stats.total) * 100)
            : 0;
          const colors: Record<string, string> = {
            LOW: "border-emerald-500 text-emerald-500 bg-emerald-50 hover:bg-emerald-100/60",
            MEDIUM:
              "border-blue-500 text-blue-500 bg-blue-50 hover:bg-blue-100/60",
            HIGH: "border-amber-500 text-amber-500 bg-amber-50 hover:bg-amber-100/60",
            CRITICAL:
              "border-rose-500 text-rose-500 bg-rose-50 hover:bg-rose-100/60",
          };

          return (
            <div
              key={priority}
              onClick={() =>
                router.push(
                  `/admin/issues?priority=${priority.toLowerCase()}`,
                )
              }
              className={`w-28 h-28 rounded-full border-2 ${colors[priority]} flex flex-col items-center justify-center text-center shadow-sm cursor-pointer hover:scale-105 active:scale-95 transition-all duration-200`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider">
                {priority}
              </span>
              <span className="text-xl font-black mt-1 leading-none">
                {count}
              </span>
              <span className="text-[10px] font-bold mt-1 opacity-80">
                {percent}% share
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
