import { Inbox, CheckCircle2, Clock, AlertTriangle, Star, ShieldCheck } from 'lucide-react';
import { KpiStrip, type KpiStripItem } from '@/features/dashboard/components/KpiStrip';
import type { AnalyticsData } from '../../types';

function formatResolutionTime(ms: number) {
  if (ms <= 0) return 'N/A';
  const hours = ms / (1000 * 60 * 60);
  if (hours < 24) {
    return `${hours.toFixed(1)} hrs`;
  }
  const days = hours / 24;
  return `${days.toFixed(1)} days`;
}

type PerformanceMetricsProps = {
  data: AnalyticsData;
  scope?: 'department' | 'personal';
};

export function PerformanceMetrics({ data, scope }: PerformanceMetricsProps) {
  const effectiveScope = scope ?? data.scope ?? 'department';
  const isPersonal = effectiveScope === 'personal';
  const overduePercent = data.openIssues ? Math.round((data.overdueIssues / data.openIssues) * 100) : 0;
  const ftf = data.firstTimeFix;

  const items: KpiStripItem[] = [
    {
      label: isPersonal ? 'My Open Issues' : 'Open Issues',
      value: data.openIssues,
      subtitle: isPersonal ? 'Assigned or assisting tasks' : 'Department pending & active queue',
      icon: Inbox,
      iconClassName: 'text-[var(--color-status-progress-fg)]',
    },
    {
      label: isPersonal ? 'My Resolved' : 'Resolved',
      value: data.resolvedIssues,
      subtitle: isPersonal ? 'Tasks you led or assisted resolving' : 'Department issues resolved',
      icon: CheckCircle2,
      iconClassName: 'text-[var(--color-status-resolved-fg)]',
    },
    {
      label: 'Resolution Time',
      value: formatResolutionTime(data.averageResolutionTimeMs),
      subtitle: 'Average duration from creation',
      icon: Clock,
      iconClassName: 'text-[var(--accent-signal)]',
    },
    {
      label: 'Overdue',
      value: data.overdueIssues,
      subtitle: `${overduePercent}% of ${isPersonal ? 'your open tasks' : 'open queue'} overdue`,
      icon: AlertTriangle,
      iconClassName: 'text-[var(--color-status-critical-fg)]',
    },
    {
      label: 'Satisfaction',
      value: data.ratingsCount > 0 ? `${data.studentSatisfaction}%` : 'N/A',
      subtitle: data.ratingsCount > 0 ? `${data.averageRating.toFixed(1)} / 5.0 (${data.ratingsCount} ratings)` : 'No ratings submitted',
      icon: Star,
      iconClassName: 'text-amber-500 dark:text-amber-400',
    },
    {
      label: 'First-Time Fix',
      value: ftf && ftf.firstTimeFixRate !== null ? `${ftf.firstTimeFixRate}%` : 'N/A',
      subtitle:
        ftf && ftf.evaluatedCount > 0
          ? `${ftf.verifiedFirstTryCount}/${ftf.evaluatedCount} verified 1st try · ${ftf.disputedIssuesCount} disputed`
          : 'No verified completions yet',
      icon: ShieldCheck,
      iconClassName: 'text-[var(--color-status-resolved-fg)]',
    },
  ];

  return (
    <KpiStrip
      items={items}
      columnsClassName="sm:grid-cols-2 lg:grid-cols-3 [&>*:nth-child(n+4)]:border-t [&>*:nth-child(n+4)]:border-border"
    />
  );
}
