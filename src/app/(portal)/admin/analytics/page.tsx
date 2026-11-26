"use client";

import { fetchWithAuth } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Loader2,
} from "lucide-react";
import { TopMetrics } from "@/features/dashboard/components/admin-analytics/TopMetrics";
import { StatusDistribution } from "@/features/dashboard/components/admin-analytics/StatusDistribution";
import { CategoryDistribution } from "@/features/dashboard/components/admin-analytics/CategoryDistribution";
import { PriorityBreakdown } from "@/features/dashboard/components/admin-analytics/PriorityBreakdown";
import { DiagnosticAdvice } from "@/features/dashboard/components/admin-analytics/DiagnosticAdvice";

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

  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const res = await fetchWithAuth("/api/dashboard/admin", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch analytics");
      const json = await res.json();
      return json.analytics;
    },
    enabled: !!token,
  });

  const stats = analyticsData || {
    total: 0,
    byStatus: { REPORTED: 0, ASSIGNED: 0, IN_PROGRESS: 0, VERIFICATION: 0, RESOLVED: 0, REJECTED: 0 },
    byCategory: { DORMITORY: 0, WATER: 0, ELECTRICITY: 0, CLASSROOM: 0, CAFETERIA: 0, ENVIRONMENT: 0, SECURITY: 0 },
    byPriority: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
    resolutionRate: 0,
    activeQueue: 0,
  };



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
          <TopMetrics stats={stats} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <StatusDistribution stats={stats} />
            <CategoryDistribution stats={stats} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <PriorityBreakdown stats={stats} />
            <DiagnosticAdvice stats={stats} />
          </div>
        </>
      )}
    </div>
  );
}
