"use client";

import { Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalyticsStats } from "./types";
import { useRouter } from "next/navigation";

export function DiagnosticAdvice({
  stats,
}: {
  stats: AnalyticsStats;
}) {
  const router = useRouter();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-bold flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-500" /> System
          Insights
        </CardTitle>
        <CardDescription>
          Automated diagnostic recommendations.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground pt-2">
        <div
          onClick={() => router.push("/admin/issues?status=ACTIVE")}
          className="p-3 bg-secondary/30 hover:bg-secondary/50 rounded-lg cursor-pointer transition-colors"
        >
          <h4 className="font-semibold text-foreground mb-1">
            Queue Load Advice
          </h4>
          <p>
            {stats.activeQueue > 10
              ? "High queue density detected. We suggest re-evaluating workload allocations and verifying staff shift scopes."
              : "Queue density is within nominal limits. Response workflows are operating efficiently."}
          </p>
        </div>
        <div
          onClick={() =>
            router.push("/admin/issues?status=VERIFICATION")
          }
          className="p-3 bg-secondary/30 hover:bg-secondary/50 rounded-lg cursor-pointer transition-colors"
        >
          <h4 className="font-semibold text-foreground mb-1">
            Resolution Rate Advice
          </h4>
          <p>
            {stats.resolutionRate < 50
              ? "Resolution rate is currently below 50%. Prioritize verification checks and speed up department assignments."
              : "Resolution efficiency index is strong. Maintain the current operational cadence."}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
