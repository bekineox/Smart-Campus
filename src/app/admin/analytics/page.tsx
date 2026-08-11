"use client";

import { fetchWithAuth } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import {
  BarChart3,
  Loader2,
  TrendingUp,
  Activity,
  Sparkles,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Issue = {
  id: string;
  category:
    | "DORMITORY"
    | "WATER"
    | "ELECTRICITY"
    | "CLASSROOM"
    | "CAFETERIA"
    | "ENVIRONMENT"
    | "SECURITY";
  status:
    | "REPORTED"
    | "ASSIGNED"
    | "IN_PROGRESS"
    | "VERIFICATION"
    | "RESOLVED"
    | "REJECTED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  createdAt: string;
};

export default function AnalyticsPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem("token");
    if (!t) {
      router.push("/login");
    } else {
      setToken(t);
    }
  }, [router]);

  const { data: issues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ["admin-analytics-issues"],
    queryFn: async () => {
      const res = await fetchWithAuth("/api/issues", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch issues");
      const { data } = await res.json();
      return data;
    },
    enabled: !!token,
  });

  const stats = useMemo(() => {
    const total = issues.length;
    const byStatus = {
      REPORTED: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      VERIFICATION: 0,
      RESOLVED: 0,
      REJECTED: 0,
    };
    const byCategory = {
      DORMITORY: 0,
      WATER: 0,
      ELECTRICITY: 0,
      CLASSROOM: 0,
      CAFETERIA: 0,
      ENVIRONMENT: 0,
      SECURITY: 0,
    };
    const byPriority = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };

    issues.forEach((issue) => {
      if (byStatus[issue.status] !== undefined) byStatus[issue.status]++;
      if (byCategory[issue.category] !== undefined)
        byCategory[issue.category]++;
      if (byPriority[issue.priority] !== undefined)
        byPriority[issue.priority]++;
    });

    const resolutionRate = total
      ? Math.round((byStatus.RESOLVED / total) * 100)
      : 0;
    const activeQueue =
      byStatus.REPORTED +
      byStatus.ASSIGNED +
      byStatus.IN_PROGRESS +
      byStatus.VERIFICATION;

    return {
      total,
      byStatus,
      byCategory,
      byPriority,
      resolutionRate,
      activeQueue,
    };
  }, [issues]);

  if (!token) return null;

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary" /> Analytics Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Platform-wide diagnostics, resolution rates, and category logs.
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border rounded-xl">
          <Loader2 className="w-8 h-8 animate-spin mb-3 text-primary" />
          <p className="text-sm font-medium">Crunching operational logs...</p>
        </div>
      ) : (
        <>
          {/* Top Metric Cards */}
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left - Status Breakdown */}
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
                {Object.entries(stats.byStatus).map(([status, count]) => {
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
                      onClick={() =>
                        router.push(`/admin/issues?status=${status}`)
                      }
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

            {/* Right - Category Distribution */}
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
                {Object.entries(stats.byCategory).map(([category, count]) => {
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
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Priority Shares */}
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
                {Object.entries(stats.byPriority).map(([priority, count]) => {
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

            {/* Diagnostic Advice */}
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
          </div>
        </>
      )}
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
