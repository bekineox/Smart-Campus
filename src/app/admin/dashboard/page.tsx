'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ListChecks,
  Loader2,
  ShieldCheck,
  Users,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { ImpactLevelBadge } from '@/components/issues/impact-indicator';
import type { ImpactLevel } from '@/shared';
import { Button } from '@/components/ui/button';
import Topbar from '@/components/layout/topbar';

type Issue = {
  id: string;
  title: string;
  status: 'REPORTED' | 'ASSIGNED' | 'IN_PROGRESS' | 'VERIFICATION' | 'RESOLVED' | 'REJECTED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: string;
  location: string;
  createdAt: string;
  updatedAt: string;
  assignedDepartment?: {
    name?: string;
  } | null;
  upvotes?: Array<unknown>;
  affectedStudentsCount?: number;
  supportVotesCount?: number;
  impactLevel?: ImpactLevel;
};

type OverviewCard = {
  label: string;
  value: string;
  denominator: string;
  caption: string;
  progress: number;
  color: string;
  tint: string;
  icon: LucideIcon;
  url?: string;
};

const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });
const fullMonthFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const weekdayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const clampPercent = (value: number) => Math.max(0, Math.min(100, value));

function formatRelativeTime(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

function subscribeToTokenChange(callback: () => void) {
  if (typeof window === 'undefined') return () => {};

  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

function getTokenSnapshot() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

function RingProgress({ progress, color }: { progress: number; color: string }) {
  const safeProgress = clampPercent(progress);

  return (
    <div
      className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full"
      style={{
        background: `conic-gradient(${color} ${safeProgress * 3.6}deg, rgba(148, 163, 184, 0.22) 0deg)`,
      }}
    >
      <div className="absolute h-[58px] w-[58px] rounded-full bg-card" />
      <div className="relative text-center">
        <div className="text-[18px] font-bold leading-none text-foreground">{Math.round(safeProgress)}%</div>
        <div className="mt-1 text-[10px] font-semibold text-muted-foreground">live</div>
      </div>
    </div>
  );
}

function OverviewMetricCard({ card, loading }: { card: OverviewCard; loading: boolean }) {
  const Icon = card.icon;
  const router = useRouter();

  return (
    <div
      onClick={() => card.url && router.push(card.url)}
      className={`min-h-[154px] rounded-lg border border-border bg-card p-5 shadow-sm ${card.tint} ${
        card.url ? 'cursor-pointer hover:shadow-md hover:border-primary/20 transition-all duration-300' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-background/70 ring-1 ring-border">
            <Icon className="h-4 w-4" style={{ color: card.color }} />
          </div>
          <p className="text-[13px] font-semibold text-foreground">{card.label}</p>
        </div>
        <RingProgress progress={loading ? 0 : card.progress} color={card.color} />
      </div>
      <div className="mt-4 flex items-end gap-1">
        <span className="text-3xl font-bold leading-none text-foreground">{loading ? '--' : card.value}</span>
        <span className="pb-1 text-[12px] font-semibold text-muted-foreground">/{card.denominator}</span>
      </div>
      <p className="mt-2 text-[12px] leading-5 text-muted-foreground">{card.caption}</p>
    </div>
  );
}

function EmptyBarChart() {
  return (
    <div className="flex h-[236px] items-center justify-center rounded-lg border border-dashed border-border bg-secondary/30 text-center">
      <div>
        <BarChart3 className="mx-auto h-7 w-7 text-muted-foreground" />
        <p className="mt-3 text-[13px] font-semibold text-foreground">No trend data yet</p>
        <p className="mt-1 max-w-[220px] text-[12px] text-muted-foreground">
          New and resolved reports will appear here as issue activity grows.
        </p>
      </div>
    </div>
  );
}

function TrendChart({
  data,
}: {
  data: Array<{ label: string; opened: number; resolved: number; total: number }>;
}) {
  const maxValue = Math.max(1, ...data.map((item) => item.opened + item.resolved));
  const hasData = data.some((item) => item.opened > 0 || item.resolved > 0);

  if (!hasData) {
    return <EmptyBarChart />;
  }

  return (
    <div className="h-[236px] rounded-lg border border-border bg-secondary/25 px-4 pb-4 pt-5">
      <div className="flex h-[172px] items-end gap-2 sm:gap-3">
        {data.map((item) => {
          const openedHeight = Math.max(8, (item.opened / maxValue) * 150);
          const resolvedHeight = Math.max(item.resolved > 0 ? 8 : 0, (item.resolved / maxValue) * 150);

          return (
            <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
              <div className="flex h-[150px] w-full items-end justify-center gap-1">
                <div
                  className="w-3 rounded-t-sm bg-sky-500/80 sm:w-4"
                  style={{ height: `${openedHeight}px` }}
                  title={`${item.opened} opened`}
                />
                <div
                  className="w-3 rounded-t-sm bg-emerald-500/85 sm:w-4"
                  style={{ height: `${resolvedHeight}px` }}
                  title={`${item.resolved} resolved`}
                />
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground">{item.label}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-3 text-[12px] text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
          Opened
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          Resolved
        </span>
      </div>
    </div>
  );
}

const categoryIcons: Record<string, string> = {
  WATER: '🚰',
  ELECTRICITY: '⚡',
  DORMITORY: '🏠',
  CLASSROOM: '📚',
  CAFETERIA: '🍽',
  ENVIRONMENT: '🌳',
  SECURITY: '🔒',
};

function ImpactWidget({ issues }: { issues: Issue[] }) {
  const router = useRouter();
  const impacted = useMemo(() => {
    return issues
      .filter((issue) => (issue.affectedStudentsCount ?? 0) > 0)
      .sort((a, b) => (b.affectedStudentsCount ?? 0) - (a.affectedStudentsCount ?? 0))
      .slice(0, 5);
  }, [issues]);

  const totalAffected = impacted.reduce(
    (sum, issue) => sum + (issue.affectedStudentsCount ?? 0),
    0
  );

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-muted-foreground">Issue Impact</p>
          <h2 className="mt-1 text-[18px] font-bold text-foreground">Affected Students</h2>
        </div>
        <Users className="h-5 w-5 text-primary" />
      </div>

      <div className="mb-4 rounded-lg bg-primary/5 px-4 py-3 text-center">
        <p className="text-3xl font-bold text-primary">{totalAffected}</p>
        <p className="text-[12px] font-semibold text-muted-foreground">total students across top issues</p>
      </div>

      <div className="space-y-3">
        {impacted.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-6 text-center">
            <p className="text-[13px] font-semibold text-foreground">No impact data</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Set affected student counts on issues to see impact.
            </p>
          </div>
        ) : (
          impacted.map((issue) => (
            <div
              key={issue.id}
              onClick={() => router.push(`/admin/issues/${issue.id}`)}
              className="border-b border-border pb-3 last:border-b-0 last:pb-0 cursor-pointer p-2 -mx-2 hover:bg-secondary/40 rounded-lg transition-colors group"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{categoryIcons[issue.category] ?? '📌'}</span>
                    <p className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary transition-colors" title={issue.title}>
                      {issue.title}
                    </p>
                  </div>
                  <p className="mt-1.5 text-[12px] text-muted-foreground">{issue.location}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[18px] font-bold text-rose-500">{issue.affectedStudentsCount ?? 0}</p>
                  <p className="text-[10px] font-semibold text-muted-foreground">students</p>
                  {issue.impactLevel && (
                    <div className="mt-1 flex justify-end">
                      <ImpactLevelBadge impactLevel={issue.impactLevel} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function CalendarWidget({
  issues,
  visibleMonth,
  onMonthChange,
}: {
  issues: Issue[];
  visibleMonth: Date;
  onMonthChange: (nextMonth: Date) => void;
}) {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const previousMonthDays = new Date(year, month, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, index) => {
    const dayOffset = index - firstDay + 1;

    if (dayOffset < 1) {
      return {
        day: previousMonthDays + dayOffset,
        inMonth: false,
        date: new Date(year, month - 1, previousMonthDays + dayOffset),
      };
    }

    if (dayOffset > daysInMonth) {
      return {
        day: dayOffset - daysInMonth,
        inMonth: false,
        date: new Date(year, month + 1, dayOffset - daysInMonth),
      };
    }

    return {
      day: dayOffset,
      inMonth: true,
      date: new Date(year, month, dayOffset),
    };
  });

  const issueCountsByDay = new Map<string, number>();
  issues.forEach((issue) => {
    const created = new Date(issue.createdAt);
    const key = `${created.getFullYear()}-${created.getMonth()}-${created.getDate()}`;
    issueCountsByDay.set(key, (issueCountsByDay.get(key) ?? 0) + 1);
  });

  const totals = cells.reduce(
    (acc, cell) => {
      if (!cell.inMonth) return acc;
      const key = `${cell.date.getFullYear()}-${cell.date.getMonth()}-${cell.date.getDate()}`;
      const count = issueCountsByDay.get(key) ?? 0;

      if (count >= 3) acc.high += 1;
      else if (count === 2) acc.medium += 1;
      else if (count === 1) acc.low += 1;
      else acc.quiet += 1;

      return acc;
    },
    { high: 0, medium: 0, low: 0, quiet: 0 }
  );

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-muted-foreground">Activity Calendar</p>
          <h2 className="mt-1 text-[18px] font-bold text-foreground">{fullMonthFormatter.format(visibleMonth)}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onMonthChange(new Date(year, month - 1, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground hover:text-foreground"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onMonthChange(new Date(year, month + 1, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground hover:text-foreground"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-1 text-center">
        {weekdayLabels.map((label, index) => (
          <div key={`${label}-${index}`} className="py-1 text-[11px] font-bold text-muted-foreground">
            {label}
          </div>
        ))}
        {cells.map((cell, index) => {
          const key = `${cell.date.getFullYear()}-${cell.date.getMonth()}-${cell.date.getDate()}`;
          const count = issueCountsByDay.get(key) ?? 0;
          const activityClass =
            count >= 3
              ? 'bg-rose-500 text-white'
              : count === 2
                ? 'bg-amber-500 text-slate-950'
                : count === 1
                  ? 'bg-emerald-500/85 text-slate-950'
                  : 'bg-secondary text-muted-foreground';

          return (
            <div
              key={`${key}-${index}`}
              className={`flex aspect-square min-h-8 items-center justify-center rounded-md text-[12px] font-bold ${
                cell.inMonth ? activityClass : 'bg-transparent text-muted-foreground/40'
              }`}
              title={cell.inMonth ? `${count} issue${count === 1 ? '' : 's'} reported` : undefined}
            >
              {cell.day}
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2 border-t border-border pt-4">
        {[
          { label: 'High', value: totals.high, color: 'bg-rose-500' },
          { label: 'Medium', value: totals.medium, color: 'bg-amber-500' },
          { label: 'Low', value: totals.low, color: 'bg-emerald-500' },
          { label: 'Quiet', value: totals.quiet, color: 'bg-muted-foreground' },
        ].map((item) => (
          <div key={item.label} className="min-w-0 text-center">
            <div className={`mx-auto mb-1 h-2.5 w-2.5 rounded-full ${item.color}`} />
            <p className="text-[13px] font-bold text-foreground">{item.value}</p>
            <p className="truncate text-[10px] font-semibold text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const token = useSyncExternalStore(subscribeToTokenChange, getTokenSnapshot, () => null);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [impactSortBy, setImpactSortBy] = useState<'impactLevel' | 'affectedStudentsCount'>(
    'affectedStudentsCount'
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem('token')) {
      router.push('/login');
    }
  }, [router]);

  const { data: issues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ['admin-dashboard-issues', token, impactSortBy],
    queryFn: async () => {
      const response = await fetchWithAuth(
        `/api/issues?sortBy=${impactSortBy}&sortOrder=desc`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          router.push('/login');
        }
        throw new Error('Failed to fetch issues');
      }

      return response.json();
    },
    enabled: !!token,
  });

  const dashboard = useMemo(() => {
    let reported = 0, assigned = 0, inProgress = 0, verification = 0, resolved = 0, rejected = 0;
    let critical = 0;
    let totalVotes = 0;

    // Performance optimization: Using a single pass O(n) loop to aggregate all data
    // instead of creating multiple intermediate arrays with 20+ .filter() calls.
    const deptStats: Record<string, { total: number; active: number; resolved: number }> = {};
    const trendMonths: Record<string, { opened: number; resolved: number }> = {};

    const now = new Date();
    // Pre-calculate 8 months range for trend
    for (let i = 0; i < 8; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - (7 - i), 1);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      trendMonths[key] = { opened: 0, resolved: 0 };
    }

    for (const issue of issues) {
      // 1. Status counts
      switch (issue.status) {
        case 'REPORTED': reported++; break;
        case 'ASSIGNED': assigned++; break;
        case 'IN_PROGRESS': inProgress++; break;
        case 'VERIFICATION': verification++; break;
        case 'RESOLVED': resolved++; break;
        case 'REJECTED': rejected++; break;
      }

      // 2. Priority
      if (issue.priority === 'CRITICAL') {
        critical++;
      }

      // 3. Upvotes
      totalVotes += issue.upvotes?.length ?? 0;

      // 4. Trend counts (Month grouping)
      const created = new Date(issue.createdAt);
      const createdKey = `${created.getFullYear()}-${created.getMonth()}`;
      if (trendMonths[createdKey]) {
        trendMonths[createdKey].opened++;
      }

      if (issue.status === 'RESOLVED') {
        const updated = new Date(issue.updatedAt);
        const updatedKey = `${updated.getFullYear()}-${updated.getMonth()}`;
        if (trendMonths[updatedKey]) {
          trendMonths[updatedKey].resolved++;
        }
      }

      // 5. Department rows
      const deptKey = issue.assignedDepartment?.name ?? 'Unassigned';
      if (!deptStats[deptKey]) {
        deptStats[deptKey] = { total: 0, active: 0, resolved: 0 };
      }
      deptStats[deptKey].total++;
      if (issue.status === 'RESOLVED') deptStats[deptKey].resolved++;
      if (issue.status !== 'RESOLVED' && issue.status !== 'REJECTED') deptStats[deptKey].active++;
    }

    const total = issues.length;
    const active = reported + assigned + inProgress + verification;
    const assignedOrBeyond = assigned + inProgress + verification + resolved;
    const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;
    const assignmentRate = total ? Math.round((assignedOrBeyond / total) * 100) : 0;
    const escalationRate = total ? Math.round((critical / total) * 100) : 0;
    const engagementRate = total ? Math.min(100, Math.round((totalVotes / Math.max(total, 1)) * 25)) : 0;

    const overviewCards: OverviewCard[] = [
      {
        label: 'All Issues',
        value: String(total),
        denominator: String(Math.max(total + active, 1)),
        caption: `${active} active cases need admin visibility`,
        progress: total ? Math.round((total / Math.max(total + active, 1)) * 100) : 0,
        color: '#38BDF8',
        tint: 'bg-sky-500/5',
        icon: ListChecks,
        url: '/admin/issues',
      },
      {
        label: 'Assigned Flow',
        value: String(assignedOrBeyond),
        denominator: String(Math.max(total, 1)),
        caption: `${assignmentRate}% of reports have an owner`,
        progress: assignmentRate,
        color: '#2DD4BF',
        tint: 'bg-teal-500/5',
        icon: ShieldCheck,
        url: '/admin/issues?status=ASSIGNED',
      },
      {
        label: 'Resolved',
        value: String(resolved),
        denominator: String(Math.max(total, 1)),
        caption: `${resolutionRate}% of campus reports are resolved`,
        progress: resolutionRate,
        color: '#22C55E',
        tint: 'bg-emerald-500/5',
        icon: CheckCircle2,
        url: '/admin/issues?status=RESOLVED',
      },
      {
        label: 'Critical',
        value: String(critical),
        denominator: String(Math.max(total, 1)),
        caption: `${escalationRate}% currently marked critical priority`,
        progress: escalationRate,
        color: '#F43F5E',
        tint: 'bg-rose-500/5',
        icon: AlertTriangle,
        url: '/admin/issues?priority=CRITICAL',
      },
    ];

    const trend = Array.from({ length: 8 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (7 - index), 1);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      const data = trendMonths[key] || { opened: 0, resolved: 0 };

      return {
        label: monthFormatter.format(date),
        opened: data.opened,
        resolved: data.resolved,
        total: data.opened + data.resolved,
      };
    });

    const departmentRows = Object.entries(deptStats)
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5);

    return {
      total,
      active,
      reported,
      assigned,
      inProgress,
      verification,
      resolved,
      rejected,
      totalVotes,
      resolutionRate,
      assignmentRate,
      engagementRate,
      overviewCards,
      trend,
      departmentRows,
    };
  }, [issues]);

  const recentReports = useMemo(() => {
    return [...issues]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [issues]);

  if (!token) return null;

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Admin Dashboard" subtitle="Overview of campus issues and statistics" />
      <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[13px] font-semibold text-primary">
              <CalendarDays className="h-4 w-4" />
              Campus operations overview
            </div>
            <h1 className="mt-2 text-2xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="mt-1 text-[14px] text-muted-foreground">
              Live issue volume, response progress, and department workload in one place.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[560px]">
            {[
              { label: 'Reported', value: dashboard.reported, color: 'text-sky-400', url: '/admin/issues?status=REPORTED' },
              { label: 'In Progress', value: dashboard.inProgress + dashboard.verification, color: 'text-amber-400', url: '/admin/issues?status=IN_PROGRESS' },
              { label: 'Resolved', value: dashboard.resolved, color: 'text-emerald-400', url: '/admin/issues?status=RESOLVED' },
              { label: 'Rejected', value: dashboard.rejected, color: 'text-rose-400', url: '/admin/issues?status=REJECTED' },
            ].map((item) => (
              <div
                key={item.label}
                onClick={() => router.push(item.url)}
                className="rounded-lg border border-border bg-card px-4 py-3 shadow-sm cursor-pointer hover:shadow-md hover:border-primary/20 transition-all duration-300 group"
              >
                <p className="text-[11px] font-semibold text-muted-foreground group-hover:text-primary transition-colors">{item.label}</p>
                <p className={`mt-1 text-2xl font-bold ${item.color}`}>{isLoading ? '--' : item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {dashboard.overviewCards.map((card) => (
            <OverviewMetricCard key={card.label} card={card} loading={isLoading} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-muted-foreground">Performance Overview</p>
                  <h2 className="mt-1 text-xl font-bold text-foreground">{dashboard.resolutionRate}% resolved</h2>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    {dashboard.assignmentRate}% assigned, {dashboard.engagementRate}% community engagement index
                  </p>
                </div>
                <div className="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-border bg-secondary px-3 text-[12px] font-semibold text-muted-foreground">
                  <Clock3 className="h-4 w-4" />
                  Last 8 months
                </div>
              </div>
              <TrendChart data={dashboard.trend} />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  label: 'Active Queue',
                  value: dashboard.active,
                  detail: `${dashboard.assigned} assigned, ${dashboard.reported} waiting`,
                  icon: Clock3,
                  color: 'text-amber-400',
                  url: '/admin/issues?status=ACTIVE',
                },
                {
                  label: 'Community Votes',
                  value: dashboard.totalVotes,
                  detail: 'Student support signals across issues',
                  icon: BarChart3,
                  color: 'text-sky-400',
                  url: '/admin/issues',
                },
                {
                  label: 'Verification',
                  value: dashboard.verification,
                  detail: 'Waiting for student confirmation',
                  icon: ShieldCheck,
                  color: 'text-teal-400',
                  url: '/admin/issues?status=VERIFICATION',
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    onClick={() => router.push(item.url)}
                    className="rounded-lg border border-border bg-card p-5 shadow-sm cursor-pointer hover:shadow-md hover:border-primary/20 transition-all duration-300 group"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[13px] font-semibold text-muted-foreground group-hover:text-primary transition-colors">{item.label}</p>
                      <Icon className={`h-4 w-4 ${item.color}`} />
                    </div>
                    <p className="mt-4 text-3xl font-bold text-foreground">{isLoading ? '--' : item.value}</p>
                    <p className="mt-2 text-[12px] leading-5 text-muted-foreground">{item.detail}</p>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-muted-foreground">Recent Activity</p>
                  <h2 className="mt-1 text-[18px] font-bold text-foreground">Live Reports Feed</h2>
                </div>
                <div className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <div className="divide-y divide-border">
                {recentReports.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">No reports logged yet.</p>
                ) : (
                  recentReports.map((report) => (
                    <div
                      key={report.id}
                      onClick={() => router.push(`/admin/issues/${report.id}`)}
                      className="flex items-center justify-between py-3 cursor-pointer group hover:bg-secondary/20 p-2 -mx-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-primary/10 text-base">
                          {categoryIcons[report.category] ?? '📌'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                            {report.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {report.location} • <span className="font-semibold text-foreground/80">{report.priority}</span>
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap ml-4">
                        {formatRelativeTime(report.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-muted-foreground">Department Summary</p>
                  <h2 className="mt-1 text-[18px] font-bold text-foreground">Workload</h2>
                </div>
                <Building2 className="h-5 w-5 text-primary" />
              </div>

              <div className="space-y-3">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8 text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    <span className="text-[13px] font-medium">Loading summary</span>
                  </div>
                ) : dashboard.departmentRows.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-6 text-center">
                    <p className="text-[13px] font-semibold text-foreground">No department data</p>
                    <p className="mt-1 text-[12px] text-muted-foreground">Assigned issues will be grouped here.</p>
                  </div>
                ) : (
                  dashboard.departmentRows.map(([department, stats]) => {
                    const progress = stats.total ? Math.round((stats.resolved / stats.total) * 100) : 0;

                    return (
                      <div
                        key={department}
                        onClick={() => {
                          const categoryKey = department.toUpperCase();
                          router.push(`/admin/issues?category=${categoryKey}`);
                        }}
                        className="border-b border-border pb-3 last:border-b-0 last:pb-0 cursor-pointer p-2 -mx-2 hover:bg-secondary/40 rounded-lg transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary transition-colors">{department}</p>
                          <p className="text-[12px] font-bold text-muted-foreground">{stats.total} total</p>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                          <span>{stats.active} active</span>
                          <span>{progress}% resolved</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <CalendarWidget issues={issues} visibleMonth={visibleMonth} onMonthChange={setVisibleMonth} />

            <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-[13px] font-semibold text-muted-foreground">Quick Admin Commands</p>
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={() => router.push('/admin/assignments')}
                  variant="outline"
                  className="text-xs font-semibold h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80"
                >
                  🚀 <span className="truncate">Assign Issues</span>
                </Button>
                <Button
                  onClick={() => router.push('/admin/announcements')}
                  variant="outline"
                  className="text-xs font-semibold h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80"
                >
                  📢 <span className="truncate">Broadcast Alert</span>
                </Button>
                <Button
                  onClick={() => router.push('/admin/departments')}
                  variant="outline"
                  className="text-xs font-semibold h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80"
                >
                  👥 <span className="truncate">Manage Teams</span>
                </Button>
                <Button
                  onClick={() => router.push('/admin/settings')}
                  variant="outline"
                  className="text-xs font-semibold h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80"
                >
                  ⚙️ <span className="truncate">System Config</span>
                </Button>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <label className="text-[12px] font-semibold text-muted-foreground">Sort impact by</label>
              <select
                value={impactSortBy}
                onChange={(e) =>
                  setImpactSortBy(e.target.value as 'impactLevel' | 'affectedStudentsCount')
                }
                className="mt-1.5 flex h-9 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="affectedStudentsCount">Affected student count</option>
                <option value="impactLevel">Impact level</option>
              </select>
            </div>

            <ImpactWidget issues={issues} />

          </div>
        </div>
      </div>
    </div>
  );
}
