"use client";

import { fetchWithAuth } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { downloadCsv, getCsvDateStamp, type CsvCell } from "@/lib/csv";
import Topbar from "@/components/layout/topbar";
import { PageContainer } from "@/components/layout/page-container";
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { CardSkeletonList } from "@/components/ui/feedback/loading-state";
import { ErrorState } from "@/components/ui/feedback/error-state";
import { TopMetrics } from "@/features/dashboard/components/admin-analytics/TopMetrics";
import { StatusDistribution } from "@/features/dashboard/components/admin-analytics/StatusDistribution";
import { CategoryDistribution } from "@/features/dashboard/components/admin-analytics/CategoryDistribution";
import { PriorityBreakdown } from "@/features/dashboard/components/admin-analytics/PriorityBreakdown";
import { DiagnosticAdvice } from "@/features/dashboard/components/admin-analytics/DiagnosticAdvice";

export default function AnalyticsPage() {
  const router = useRouter();

  const {
    data: analyticsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const res = await fetchWithAuth("/api/dashboard/admin");
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/login");
        }
        throw new Error("Failed to fetch analytics");
      }
      const json = await res.json();
      return json.analytics;
    },
  });

  const stats = analyticsData || {
    total: 0,
    byStatus: { REPORTED: 0, ASSIGNED: 0, IN_PROGRESS: 0, VERIFICATION: 0, RESOLVED: 0, REJECTED: 0 },
    byCategory: { DORMITORY: 0, WATER: 0, ELECTRICITY: 0, CLASSROOM: 0, CAFETERIA: 0, ENVIRONMENT: 0, SECURITY: 0 },
    byPriority: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
    resolutionRate: 0,
    activeQueue: 0,
  };

  const handleExportCsv = () => {
    if (stats.total === 0) return;
    const rows: CsvCell[][] = [
      ["Summary", "Total Reported Issues", stats.total],
      ["Summary", "Active Queue", stats.activeQueue],
      ["Summary", "Resolution Rate (%)", stats.resolutionRate],
      ...Object.entries(stats.byStatus ?? {}).map(([key, count]) => [
        "Status Breakdown",
        key,
        Number(count),
      ]),
      ...Object.entries(stats.byCategory ?? {}).map(([key, count]) => [
        "Category Breakdown",
        key,
        Number(count),
      ]),
      ...Object.entries(stats.byPriority ?? {}).map(([key, count]) => [
        "Priority Breakdown",
        key,
        Number(count),
      ]),
    ];

    downloadCsv(
      `campus-analytics-${getCsvDateStamp()}.csv`,
      ["Section", "Dimension", "Count / Value"],
      rows
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Institutional Insights
            </p>
            <PageHeaderHeading className="mt-1">
              Campus Analytics
            </PageHeaderHeading>
            <PageHeaderDescription>
              Platform-wide resolution diagnostics, category breakdown, and priority distribution.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              type="button"
              variant="outline"
              className="h-9 gap-1.5"
              disabled={isLoading || isError || stats.total === 0}
              onClick={handleExportCsv}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Link href="/admin/dashboard">
              <Button variant="outline" className="h-9">
                Executive Dashboard
              </Button>
            </Link>
            <Link href="/admin/issues">
              <Button className="h-9">
                Browse Issues
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {isLoading ? (
          <div className="space-y-6">
            <CardSkeletonList count={4} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />
            <CardSkeletonList count={2} columns="grid-cols-1 lg:grid-cols-2" />
          </div>
        ) : isError ? (
          <ErrorState
            description={error instanceof Error ? error.message : "Failed to load analytics data."}
            action={
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            }
          />
        ) : (
          <>
            <TopMetrics stats={stats} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <StatusDistribution stats={stats} />
              <CategoryDistribution stats={stats} />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <PriorityBreakdown stats={stats} />
              <DiagnosticAdvice stats={stats} />
            </div>
          </>
        )}
      </PageContainer>
    </div>
  );
}
