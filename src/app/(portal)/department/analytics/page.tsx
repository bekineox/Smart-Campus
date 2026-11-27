'use client';

import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';
import { downloadCsv, getCsvDateStamp, type CsvCell } from '@/lib/csv';
import Topbar from '@/components/layout/topbar';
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

import { useDepartmentAnalytics } from '@/features/departments/hooks/use-department-analytics';
import { PerformanceMetrics } from '@/features/departments/components/analytics/PerformanceMetrics';
import { OperationalAdvisory } from '@/features/departments/components/analytics/OperationalAdvisory';
import { StudentSatisfactionCard } from '@/features/departments/components/analytics/StudentSatisfactionCard';
import { FirstTimeFixCard } from '@/features/departments/components/analytics/FirstTimeFixCard';
import { TechnicianScoreboard } from '@/features/departments/components/analytics/TechnicianScoreboard';

export default function DepartmentAnalyticsPage() {
  const { data, isLoading, error, isManager } = useDepartmentAnalytics();

  const hasIssues = Boolean(data && (data.openIssues > 0 || data.resolvedIssues > 0));

  const handleExportCsv = () => {
    if (!data || !hasIssues) return;
    const avgResolutionHours = data.averageResolutionTimeMs
      ? Number((data.averageResolutionTimeMs / (1000 * 60 * 60)).toFixed(2))
      : 0;

    const rows: CsvCell[][] = [
      ['Summary', 'Open Issues', data.openIssues],
      ['Summary', 'Resolved Issues', data.resolvedIssues],
      ['Summary', 'Overdue Issues', data.overdueIssues],
      ['Summary', 'Due Soon Issues', data.dueSoonIssues ?? 0],
      ['Summary', 'Avg Resolution Time (Hours)', avgResolutionHours],
      ['Summary', 'First-Time-Fix Rate (%)', data.firstTimeFix?.firstTimeFixRate ?? 'N/A'],
      ['Summary', 'Disputed Verifications', data.firstTimeFix?.disputedIssuesCount ?? 0],
      ['Summary', 'Student Satisfaction (%)', data.studentSatisfaction],
      ['Summary', 'Average Rating', data.averageRating ?? 'N/A'],
      ['Summary', 'Verified Ratings Count', data.ratingsCount],
    ];

    for (const member of data.scoreboard ?? []) {
      rows.push([
        'Technician Scoreboard',
        member.name || 'Staff Member',
        `${member.resolvedCount} resolved (FTF: ${member.firstTimeFixRate ?? 'N/A'}%, Avg rating: ${member.averageRating ?? 'N/A'})`,
      ]);
    }

    downloadCsv(
      `department-analytics-${getCsvDateStamp()}.csv`,
      ['Section', 'Metric / Technician', 'Value'],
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
              Department Performance
            </p>
            <PageHeaderHeading className="mt-1">
              Department Analytics
            </PageHeaderHeading>
            <PageHeaderDescription>
              Resolution turnaround times, student satisfaction ratings, and team throughput.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              type="button"
              variant="outline"
              className="h-9 gap-1.5"
              disabled={isLoading || !data || !hasIssues}
              onClick={handleExportCsv}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Link href="/department/dashboard">
              <Button variant="outline" className="h-9">
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Back to Dashboard
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {isLoading ? (
          <div className="space-y-6">
            <CardSkeletonList count={4} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />
            <CardSkeletonList count={2} columns="grid-cols-1 md:grid-cols-2" />
          </div>
        ) : error || !data ? (
          <ErrorState
            description={error?.message ?? 'Could not retrieve department analytics from the server.'}
          />
        ) : (
          <>
            <PerformanceMetrics data={data} />

            <section className="grid gap-6 md:grid-cols-2">
              <OperationalAdvisory data={data} hasIssues={hasIssues} />
              <StudentSatisfactionCard data={data} />
            </section>

            <FirstTimeFixCard metrics={data.firstTimeFix} />

            <TechnicianScoreboard data={data} isManager={isManager} />
          </>
        )}
      </PageContainer>
    </div>
  );
}
