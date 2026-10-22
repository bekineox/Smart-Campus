"use client";

import { Activity, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { AnalyticsStats } from "./types";
import { useRouter } from "next/navigation";

export function TopMetrics({
  stats,
}: {
  stats: AnalyticsStats;
}) {
  const router = useRouter();
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <Card
        onClick={() => router.push("/admin/issues")}
        className="hover:shadow-md hover:border-primary/40 cursor-pointer transition-all duration-300"
      >
        <CardContent className="pt-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Reports
              </p>
              <h3 className="text-3xl font-black mt-2 text-foreground">
                {stats.total}
              </h3>
            </div>
            <div className="p-2 rounded bg-primary/10 text-primary">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[12px] text-muted-foreground mt-2">
            Cumulative reports logged
          </p>
        </CardContent>
      </Card>

      <Card
        onClick={() => router.push("/admin/issues?status=ACTIVE")}
        className="hover:shadow-md hover:border-amber-500/40 cursor-pointer transition-all duration-300"
      >
        <CardContent className="pt-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Active Queue
              </p>
              <h3 className="text-3xl font-black mt-2 text-amber-500">
                {stats.activeQueue}
              </h3>
            </div>
            <div className="p-2 rounded bg-amber-500/10 text-amber-500">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[12px] text-muted-foreground mt-2">
            Pending resolution flow
          </p>
        </CardContent>
      </Card>

      <Card
        onClick={() => router.push("/admin/issues?status=RESOLVED")}
        className="hover:shadow-md hover:border-emerald-500/40 cursor-pointer transition-all duration-300"
      >
        <CardContent className="pt-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Resolved Cases
              </p>
              <h3 className="text-3xl font-black mt-2 text-emerald-500">
                {stats.byStatus.RESOLVED}
              </h3>
            </div>
            <div className="p-2 rounded bg-emerald-500/10 text-emerald-500">
              <CheckCircle2Icon className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[12px] text-muted-foreground mt-2">
            Successfully completed issues
          </p>
        </CardContent>
      </Card>

      <Card
        onClick={() => router.push("/admin/issues")}
        className="hover:shadow-md hover:border-primary/40 cursor-pointer transition-all duration-300"
      >
        <CardContent className="pt-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Resolution Rate
              </p>
              <h3 className="text-3xl font-black mt-2 text-primary">
                {stats.resolutionRate}%
              </h3>
            </div>
            <div className="p-2 rounded bg-primary/10 text-primary">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[12px] text-muted-foreground mt-2">
            Resolution efficiency index
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function CheckCircle2Icon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
