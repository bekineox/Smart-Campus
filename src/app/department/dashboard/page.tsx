'use client';

import { fetchWithAuth } from '@/lib/api';
import { useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Topbar from '@/components/layout/topbar';
import { CheckCircle2, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import type { IssueLike } from '@/lib/design-system';

import { OverviewMetricCard } from '@/components/dashboard/OverviewMetricCard';
import { RecentIssues } from '@/components/dashboard/RecentIssues';
import type { DashboardMetric } from '@/components/dashboard/types';

type KPIStats = {
  assigned: number;
  inProgress: number;
  overdue: number;
  resolvedThisMonth: number;
};

const subscribeToAuthToken = (onStoreChange: () => void) => {
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
};

const getAuthTokenSnapshot = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
};
const getServerAuthTokenSnapshot = () => null;

export default function DepartmentDashboardPage() {
  const router = useRouter();
  const token = useSyncExternalStore(
    subscribeToAuthToken,
    getAuthTokenSnapshot,
    getServerAuthTokenSnapshot
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && !token) {
      router.push('/login');
    }
  }, [router, token]);

  const { data: stats, isLoading } = useQuery<KPIStats>({
    queryKey: ['department-stats', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues/department/stats', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          router.push('/login');
        }
        throw new Error('Failed to fetch stats');
      }

      const json = await response.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  const { data: issues = [], isLoading: issuesLoading } = useQuery<IssueLike[]>({
    queryKey: ['department-issues', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch issues');
      }

      const json = await response.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  const kpiCards: DashboardMetric[] = [
    {
      label: 'Assigned Issues',
      value: stats?.assigned ?? 0,
      icon: CheckCircle2,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
      subtitle: 'Issues assigned to your department',
      href: '/department/issues?status=ASSIGNED',
    },
    {
      label: 'In Progress',
      value: stats?.inProgress ?? 0,
      icon: Clock,
      color: 'text-amber-500',
      bg: 'bg-amber-500/10',
      subtitle: 'Currently being worked on',
      href: '/department/issues?status=IN_PROGRESS',
    },
    {
      label: 'Overdue Issues',
      value: stats?.overdue ?? 0,
      icon: AlertCircle,
      color: 'text-red-500',
      bg: 'bg-red-500/10',
      subtitle: 'In progress for more than 7 days',
      href: '/department/issues?status=IN_PROGRESS',
    },
    {
      label: 'Resolved This Month',
      value: stats?.resolvedThisMonth ?? 0,
      icon: TrendingUp,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10',
      subtitle: 'Successfully completed issues',
      href: '/department/issues?status=RESOLVED',
    },
  ];

  const activeIssues = issues
    .filter(
      (issue) =>
        (issue.status === 'ASSIGNED' || issue.status === 'IN_PROGRESS') &&
        (issue.affectedStudentsCount ?? 0) > 0
    )
    .sort((a, b) => (b.affectedStudentsCount ?? 0) - (a.affectedStudentsCount ?? 0))
    .slice(0, 5);

  if (!token) return null;

  return (
    <>
      <Topbar title="Department Dashboard" subtitle="Overview of issues assigned to your department." />
      <div className="p-8 space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => (
            <OverviewMetricCard key={card.label} metric={card} isLoading={isLoading} />
          ))}
        </div>

        <div className="grid grid-cols-1">
          {issuesLoading ? (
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
    </>
  );
}
