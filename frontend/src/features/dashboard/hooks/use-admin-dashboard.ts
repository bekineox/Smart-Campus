import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Inbox,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import {
  formatResolutionDuration,
  type DashboardMetric,
} from '@/features/dashboard/components/types';

export function useAdminDashboard() {
  const router = useRouter();
  const [impactSortBy, setImpactSortBy] = useState<'impactLevel' | 'affectedStudentsCount'>(
    'affectedStudentsCount'
  );

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/admin');

      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch dashboard data');
      }

      const json = await response.json();
      return json.dashboard;
    },
  });

  const dashboard = dashboardData || {
    total: 0,
    reported: 0,
    assigned: 0,
    inProgress: 0,
    verification: 0,
    resolved: 0,
    rejected: 0,
    active: 0,
    unassigned: 0,
    overdue: 0,
    assignedOrBeyond: 0,
    critical: 0,
    totalVotes: 0,
    resolutionRate: 0,
    assignmentRate: 0,
    escalationRate: 0,
    engagementRate: 0,
    averageResolutionTimeMs: 0,
    byCategory: {},
    byPriority: {},
    trend: [],
    departmentRows: [],
    departmentPerformance: [],
    recentReports: [],
    attentionIssues: [],
    recentActivity: [],
    activityLevels: {},
    issuesByImpactLevel: [],
    issuesByAffectedCount: [],
  };

  const avgResolutionLabel = formatResolutionDuration(dashboard.averageResolutionTimeMs ?? 0);

  const executiveKpis = useMemo<DashboardMetric[]>(
    () => [
      {
        label: 'Total Reported Issues',
        value: dashboard.total,
        subtitle: `${dashboard.active} open · ${dashboard.resolved} resolved`,
        icon: ClipboardList,
        color: 'text-[var(--accent-signal)]',
        bg: 'bg-[var(--accent-signal-soft)]',
        href: '/admin/issues',
      },
      {
        label: 'Open & Unassigned',
        value: dashboard.active,
        subtitle: `${dashboard.unassigned ?? 0} awaiting department routing`,
        icon: Inbox,
        color: 'text-[var(--color-status-progress-fg)]',
        bg: 'bg-[var(--color-status-progress)]',
        href: '/admin/assignments',
      },
      {
        label: 'Campus Resolution Rate',
        value: `${dashboard.resolutionRate}%`,
        subtitle: `Avg resolution time: ${avgResolutionLabel}`,
        icon: CheckCircle2,
        color: 'text-[var(--color-status-resolved-fg)]',
        bg: 'bg-[var(--color-status-resolved)]',
        href: '/admin/analytics',
      },
      {
        label: 'Overdue & Critical',
        value: dashboard.overdue ?? 0,
        subtitle: `${dashboard.critical} critical priority currently active`,
        icon: AlertTriangle,
        color: 'text-rose-600 dark:text-rose-400',
        bg: 'bg-rose-500/10',
        href: '/admin/issues?priority=CRITICAL',
      },
    ],
    [dashboard, avgResolutionLabel]
  );

  const sortedIssues =
    impactSortBy === 'impactLevel'
      ? dashboard.issuesByImpactLevel
      : dashboard.issuesByAffectedCount;

  return {
    dashboard,
    isLoading,
    overviewCards: executiveKpis,
    avgResolutionLabel,
    sortedIssues,
    impactSortBy,
    setImpactSortBy,
  };
}
