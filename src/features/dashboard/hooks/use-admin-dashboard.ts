import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ListChecks,
  ShieldCheck,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';

export function useAdminDashboard() {
  const router = useRouter();
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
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
    total: 0, reported: 0, assigned: 0, inProgress: 0, verification: 0, resolved: 0, rejected: 0,
    active: 0, assignedOrBeyond: 0, critical: 0, totalVotes: 0, resolutionRate: 0, assignmentRate: 0, escalationRate: 0, engagementRate: 0,
    trend: [], departmentRows: [], recentReports: [], activityLevels: {},
    issuesByImpactLevel: [], issuesByAffectedCount: []
  };

  const overviewCards = useMemo(() => [
    {
      label: 'All Issues',
      value: String(dashboard.total),
      denominator: String(Math.max(dashboard.total + dashboard.active, 1)),
      subtitle: `${dashboard.active} active cases need admin visibility`,
      progress: dashboard.total ? Math.round((dashboard.total / Math.max(dashboard.total + dashboard.active, 1)) * 100) : 0,
      color: '#1D63DC',
      bg: 'bg-[#EBF3FF]/50 dark:bg-blue-500/10',
      icon: ListChecks,
      href: '/admin/issues',
    },
    {
      label: 'Assigned Flow',
      value: String(dashboard.assignedOrBeyond),
      denominator: String(Math.max(dashboard.total, 1)),
      subtitle: `${dashboard.assignmentRate}% of reports have an owner`,
      progress: dashboard.assignmentRate,
      color: '#7C3AED',
      bg: 'bg-[#F3EEFF]/50 dark:bg-violet-500/10',
      icon: ShieldCheck,
      href: '/admin/issues?status=ASSIGNED',
    },
    {
      label: 'Resolved',
      value: String(dashboard.resolved),
      denominator: String(Math.max(dashboard.total, 1)),
      subtitle: `${dashboard.resolutionRate}% of campus reports are resolved`,
      progress: dashboard.resolutionRate,
      color: '#16A34A',
      bg: 'bg-[#EAFBF0]/50 dark:bg-emerald-500/10',
      icon: CheckCircle2,
      href: '/admin/issues?status=RESOLVED',
    },
    {
      label: 'Critical',
      value: String(dashboard.critical),
      denominator: String(Math.max(dashboard.total, 1)),
      subtitle: `${dashboard.escalationRate}% currently marked critical priority`,
      progress: dashboard.escalationRate,
      color: '#E11D48',
      bg: 'bg-[#FFEBEF]/50 dark:bg-rose-500/10',
      icon: AlertTriangle,
      href: '/admin/issues?priority=CRITICAL',
    },
  ], [dashboard]);

  const activityLevels = useMemo(() => {
    const levels = new Map<string, number>();
    Object.entries(dashboard.activityLevels).forEach(([key, val]) => {
      levels.set(key, val as number);
    });
    return levels;
  }, [dashboard.activityLevels]);

  const sortedIssues = impactSortBy === 'impactLevel' ? dashboard.issuesByImpactLevel : dashboard.issuesByAffectedCount;

  return {
    dashboard,
    isLoading,
    overviewCards,
    activityLevels,
    sortedIssues,
    impactSortBy,
    setImpactSortBy,
    visibleMonth,
    setVisibleMonth,
  };
}
