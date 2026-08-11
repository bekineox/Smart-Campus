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

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['department-dashboard', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/department', {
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

      return response.json();
    },
    enabled: !!token,
  });

  const stats = dashboardData || {};
  const activeIssues = dashboardData?.activeIssues || [];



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
    </>
  );
}
