'use client';

import { fetchWithAuth } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Topbar from '@/components/layout/topbar';
import { CheckCircle2, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import type { IssueLike } from '@/lib/design-system';

import { OverviewMetricCard } from '@/features/dashboard/components/OverviewMetricCard';
import { RecentIssues } from '@/features/dashboard/components/RecentIssues';
import type { DashboardMetric } from '@/features/dashboard/components/types';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';

export default function DepartmentDashboardPage() {
  const router = useRouter();

  // Auth is handled by the department layout's verifySession.
  // No need to check localStorage here — doing so caused a race condition
  // that redirected to /login before the cookie-based session was verified.

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['department-dashboard'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/department');

      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch stats');
      }

      return response.json();
    },
  });

  const stats = dashboardData || {};
  const activeIssues = dashboardData?.activeIssues || [];



  const kpiCards: DashboardMetric[] = [
    {
      label: 'Assigned Issues',
      value: stats?.assigned ?? 0,
      icon: CheckCircle2,
      color: 'text-[#1D63DC]',
      bg: 'bg-[#EBF3FF] dark:bg-blue-500/15',
      subtitle: 'Issues assigned to your department',
      href: '/department/issues?status=ASSIGNED',
    },
    {
      label: 'In Progress',
      value: stats?.inProgress ?? 0,
      icon: Clock,
      color: 'text-[#D97706]',
      bg: 'bg-[#FEF6E6] dark:bg-amber-500/15',
      subtitle: 'Currently being worked on',
      href: '/department/issues?status=IN_PROGRESS',
    },
    {
      label: 'Overdue Issues',
      value: stats?.overdue ?? 0,
      icon: AlertCircle,
      color: 'text-[#E11D48]',
      bg: 'bg-[#FFEBEF] dark:bg-rose-500/15',
      subtitle: 'In progress for more than 7 days',
      href: '/department/issues?status=IN_PROGRESS',
    },
    {
      label: 'Resolved This Month',
      value: stats?.resolvedThisMonth ?? 0,
      icon: TrendingUp,
      color: 'text-[#16A34A]',
      bg: 'bg-[#EAFBF0] dark:bg-emerald-500/15',
      subtitle: 'Successfully completed issues',
      href: '/department/issues?status=RESOLVED',
    },
  ];



  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <div className="mx-auto max-w-7xl p-6 lg:p-8 space-y-8">
        <PageHeader variant="banner">
          <div>
            <PageHeaderHeading className="text-primary">Department Dashboard</PageHeaderHeading>
            <PageHeaderDescription>Overview of issues assigned to your department.</PageHeaderDescription>
          </div>
        </PageHeader>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => (
            <OverviewMetricCard key={card.label} metric={card} isLoading={isLoading} />
          ))}
        </div>

        <div className="grid grid-cols-1">
          {isLoading ? (
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm flex items-center justify-center py-8">
              <div className="animate-spin text-muted-foreground h-5 w-5 border-2 border-current border-t-transparent rounded-full" />
            </div>
          ) : (
            <RecentIssues
              title="Active Issues"
              subtitle="Issues requiring immediate attention"
              emptyMessage="No active issues. All assigned issues are resolved or pending assignment."
              issues={activeIssues}
              onIssueClick={(id) => router.push(`/department/issues/${id}`)}
              showDepartment={false}
            />
          )}
        </div>
      </div>
    </div>
  );
}
