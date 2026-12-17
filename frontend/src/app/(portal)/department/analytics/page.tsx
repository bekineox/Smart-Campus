'use client';

import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';
import { downloadCsv, getCsvDateStamp, type CsvCell } from '@/lib/csv';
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

import { useDepartmentAnalytics } from '@/features/departments/hooks/use-department-analytics';
import { PerformanceMetrics } from '@/features/departments/components/analytics/PerformanceMetrics';
import { OperationalAdvisory } from '@/features/departments/components/analytics/OperationalAdvisory';
import { StudentSatisfactionCard } from '@/features/departments/components/analytics/StudentSatisfactionCard';
import { FirstTimeFixCard } from '@/features/departments/components/analytics/FirstTimeFixCard';
import { TechnicianScoreboard } from '@/features/departments/components/analytics/TechnicianScoreboard';

export default function DepartmentAnalyticsPage() {
  const { data, isLoading, error, isManager, scope } = useDepartmentAnalytics();
  const isDepartmentScope = scope === 'department';

  const hasIssues = Boolean(data && (data.openIssues > 0 || data.resolvedIssues > 0));

  const handleExportCsv = () => {
    if (!data || !hasIssues) return;
    const avgResolutionHours = data.averageResolutionTimeMs
      ? Number((data.averageResolutionTimeMs / (1000 * 60 * 60)).toFixed(2))
      : 0;
    const scopeLabel = isDepartmentScope ? 'Department Summary' : 'Personal Summary';

    const rows: CsvCell[][] = [
      [scopeLabel, 'Open Issues', data.openIssues],
      [scopeLabel, 'Resolved Issues', data.resolvedIssues],
      [scopeLabel, 'Overdue Issues', data.overdueIssues],
      [scopeLabel, 'Due Soon Issues', data.dueSoonIssues ?? 0],
      [scopeLabel, 'Avg Resolution Time (Hours)', avgResolutionHours],
      [scopeLabel, 'First-Time-Fix Rate (%)', data.firstTimeFix?.firstTimeFixRate ?? 'N/A'],
      [scopeLabel, 'Disputed Verifications', data.firstTimeFix?.disputedIssuesCount ?? 0],
      [scopeLabel, 'Student Satisfaction (%)', data.studentSatisfaction],
      [scopeLabel, 'Average Rating', data.averageRating ?? 'N/A'],
      [scopeLabel, 'Verified Ratings Count', data.ratingsCount],
    ];

    for (const member of data.scoreboard ?? []) {
      rows.push([
        'Technician Scoreboard',
        member.name || 'Staff Member',
        `${member.resolvedCount} resolved (FTF: ${member.firstTimeFixRate ?? 'N/A'}%, Avg rating: ${member.averageRating ?? 'N/A'})`,
      ]);
    }

    const filePrefix = isDepartmentScope ? 'department-analytics' : 'my-performance-analytics';

    downloadCsv(
      `${filePrefix}-${getCsvDateStamp()}.csv`,
      ['Section', 'Metric / Technician', 'Value'],
      rows
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar
        title={isDepartmentScope ? 'Department Analytics' : 'My Analytics'}
        subtitle={
          isDepartmentScope
            ? 'Department-wide resolution velocity, SLA compliance, and team ratings'
            : 'Personal turnaround speed, SLA compliance, and student feedback'
        }
      />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              {isDepartmentScope ? 'Department Performance' : 'Personal Performance'}
            </p>
            <PageHeaderHeading className="mt-1">
              {isDepartmentScope ? 'Department Analytics' : 'My Performance Analytics'}
            </PageHeaderHeading>
            <PageHeaderDescription>
              {isDepartmentScope
                ? 'Department-wide resolution turnaround times, student satisfaction ratings, and team throughput.'
                : 'Resolution turnaround times, SLA status, and student ratings across tickets assigned to or assisted by you.'}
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
            <PerformanceMetrics data={data} scope={scope} />

            <section className="grid gap-6 md:grid-cols-2">
              <OperationalAdvisory data={data} hasIssues={hasIssues} scope={scope} />
              <StudentSatisfactionCard data={data} scope={scope} />
            </section>

            <FirstTimeFixCard metrics={data.firstTimeFix} />

            <TechnicianScoreboard data={data} isManager={isManager} />
          </>
        )}
      </PageContainer>
    </div>
  );
}
