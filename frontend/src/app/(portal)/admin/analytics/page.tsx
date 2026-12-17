'use client';

import { useState } from 'react';
import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, CalendarRange, Download } from 'lucide-react';
import { downloadCsv, getCsvDateStamp, type CsvCell } from '@/lib/csv';
import { cn } from '@/lib/utils';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
import { ErrorState } from '@/components/ui/feedback/error-state';
import { TopMetrics } from '@/features/dashboard/components/admin-analytics/TopMetrics';
import { StatusDistribution } from '@/features/dashboard/components/admin-analytics/StatusDistribution';
import { CategoryDistribution } from '@/features/dashboard/components/admin-analytics/CategoryDistribution';
import { PriorityBreakdown } from '@/features/dashboard/components/admin-analytics/PriorityBreakdown';
import { DiagnosticAdvice } from '@/features/dashboard/components/admin-analytics/DiagnosticAdvice';
import { DepartmentSlaScorecard } from '@/features/dashboard/components/admin-analytics/DepartmentSlaScorecard';
import type { AnalyticsStats } from '@/features/dashboard/components/admin-analytics/types';
import {
  ANALYTICS_RANGE_OPTIONS,
  type AnalyticsRange,
} from '@/features/dashboard/utils/department-scorecard';

export default function AnalyticsPage() {
  const router = useRouter();
  const [range, setRange] = useState<AnalyticsRange>('all');

  const {
    data: analyticsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<AnalyticsStats>({
    queryKey: ['admin-analytics', range],
    queryFn: async () => {
      const res = await fetchWithAuth(`/api/dashboard/admin?range=${range}`);
      if (!res.ok) {
        if (res.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch analytics');
      }
      const json = await res.json();
      return json.analytics;
    },
  });

  const stats: AnalyticsStats = analyticsData || {
    total: 0,
    byStatus: {
      REPORTED: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      VERIFICATION: 0,
      RESOLVED: 0,
      REJECTED: 0,
    },
    byCategory: {
      DORMITORY: 0,
      WATER: 0,
      ELECTRICITY: 0,
      CLASSROOM: 0,
      CAFETERIA: 0,
      ENVIRONMENT: 0,
      SECURITY: 0,
    },
    byPriority: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
    resolutionRate: 0,
    activeQueue: 0,
    range,
    departmentScorecard: [],
  };

  const scorecard = stats.departmentScorecard ?? [];

  const handleExportCsv = () => {
    if (stats.total === 0 && scorecard.length === 0) return;
    const rows: CsvCell[][] = [
      ['Summary', 'Time Range', range],
      ['Summary', 'Total Reported Issues', stats.total],
      ['Summary', 'Active Queue', stats.activeQueue],
      ['Summary', 'Resolution Rate (%)', stats.resolutionRate],
      ...Object.entries(stats.byStatus ?? {}).map(([key, count]) => [
        'Status Breakdown',
        key,
        Number(count),
      ]),
      ...Object.entries(stats.byCategory ?? {}).map(([key, count]) => [
        'Category Breakdown',
        key,
        Number(count),
      ]),
      ...Object.entries(stats.byPriority ?? {}).map(([key, count]) => [
        'Priority Breakdown',
        key,
        Number(count),
      ]),
      ...scorecard.map((row) => [
        'Department Scorecard',
        row.departmentName,
        `Total:${row.totalIssues} | SLA:${row.slaComplianceRate ?? 'N/A'}% | AvgHours:${row.avgResolutionHours ?? 'N/A'} | Overdue:${row.currentlyOverdueCount} | Rating:${row.avgRating ?? 'N/A'}`,
      ]),
    ];

    downloadCsv(
      `campus-analytics-${range}-${getCsvDateStamp()}.csv`,
      ['Section', 'Dimension', 'Count / Value'],
      rows
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Institutional Insights
            </p>
            <PageHeaderHeading className="mt-1">Campus Analytics</PageHeaderHeading>
            <PageHeaderDescription>
              Department SLA accountability, resolution diagnostics, category breakdown, and priority distribution.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 gap-1.5"
              disabled={isLoading || isError || (stats.total === 0 && scorecard.length === 0)}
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

        {/* Date-Range Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-[inset_0_1px_0_var(--specular-edge)]">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <CalendarRange className="h-4 w-4 text-primary" />
            <span>Reporting Window</span>
          </div>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Analytics reporting window"
          >
            {ANALYTICS_RANGE_OPTIONS.map((option) => {
              const isSelected = range === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setRange(option.value)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                      : 'border-border bg-card text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground'
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-6">
            <CardSkeletonList count={4} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />
            <CardSkeletonList count={2} columns="grid-cols-1 lg:grid-cols-2" />
          </div>
        ) : isError ? (
          <ErrorState
            description={error instanceof Error ? error.message : 'Failed to load analytics data.'}
            action={
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            }
          />
        ) : (
          <>
            <TopMetrics stats={stats} />

            <DepartmentSlaScorecard rows={scorecard} range={range} />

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
