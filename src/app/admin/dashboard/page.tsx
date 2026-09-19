'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ListChecks,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import Topbar from '@/components/layout/topbar';

import { OverviewMetricProgressCard } from '@/features/dashboard/components/OverviewMetricProgressCard';
import { TrendChart } from '@/features/dashboard/components/TrendChart';
import { CalendarWidget } from '@/features/dashboard/components/CalendarWidget';
import { ImpactWidget } from '@/features/dashboard/components/ImpactWidget';
import { RecentIssues } from '@/features/dashboard/components/RecentIssues';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [impactSortBy, setImpactSortBy] = useState<'impactLevel' | 'affectedStudentsCount'>(
    'affectedStudentsCount'
  );

  // Auth is handled by the admin layout's verifySession.
  // No need to check localStorage here — doing so caused a race condition
  // that redirected to /login before the cookie-based session was verified.

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['admin-dashboard', impactSortBy],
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
      caption: `${dashboard.active} active cases need admin visibility`,
      progress: dashboard.total ? Math.round((dashboard.total / Math.max(dashboard.total + dashboard.active, 1)) * 100) : 0,
      color: '#38BDF8',
      bg: 'bg-sky-500/5',
      icon: ListChecks,
      href: '/admin/issues',
    },
    {
      label: 'Assigned Flow',
      value: String(dashboard.assignedOrBeyond),
      denominator: String(Math.max(dashboard.total, 1)),
      caption: `${dashboard.assignmentRate}% of reports have an owner`,
      progress: dashboard.assignmentRate,
      color: '#2DD4BF',
      bg: 'bg-teal-500/5',
      icon: ShieldCheck,
      href: '/admin/issues?status=ASSIGNED',
    },
    {
      label: 'Resolved',
      value: String(dashboard.resolved),
      denominator: String(Math.max(dashboard.total, 1)),
      caption: `${dashboard.resolutionRate}% of campus reports are resolved`,
      progress: dashboard.resolutionRate,
      color: '#22C55E',
      bg: 'bg-emerald-500/5',
      icon: CheckCircle2,
      href: '/admin/issues?status=RESOLVED',
    },
    {
      label: 'Critical',
      value: String(dashboard.critical),
      denominator: String(Math.max(dashboard.total, 1)),
      caption: `${dashboard.escalationRate}% currently marked critical priority`,
      progress: dashboard.escalationRate,
      color: '#F43F5E',
      bg: 'bg-rose-500/5',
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

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Admin Dashboard" subtitle="Overview of campus issues and statistics" />
      <div className="mx-auto max-w-7xl space-y-8 p-6 lg:p-8">
        <PageHeader>
          <div>
            <div className="flex items-center gap-2 text-[13px] font-medium text-primary mb-1">
              <CalendarDays className="h-4 w-4" />
              Campus operations overview
            </div>
            <PageHeaderHeading>Admin Dashboard</PageHeaderHeading>
            <PageHeaderDescription>
              Live issue volume, response progress, and department workload in one place.
            </PageHeaderDescription>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:w-[560px] shrink-0">
            {[
              { label: 'Reported', value: dashboard.reported, color: 'text-info', url: '/admin/issues?status=REPORTED' },
              { label: 'In Progress', value: dashboard.inProgress + dashboard.verification, color: 'text-warning', url: '/admin/issues?status=IN_PROGRESS' },
              { label: 'Resolved', value: dashboard.resolved, color: 'text-success', url: '/admin/issues?status=RESOLVED' },
              { label: 'Rejected', value: dashboard.rejected, color: 'text-destructive', url: '/admin/issues?status=REJECTED' },
            ].map((item) => (
              <div
                key={item.label}
                onClick={() => router.push(item.url)}
                className="flex flex-col justify-center rounded-lg border border-border bg-card px-4 py-3 shadow-sm cursor-pointer hover:border-primary/30 transition-colors group"
              >
                <p className="text-[12px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">{item.label}</p>
                <p className={`mt-1 text-2xl font-bold ${item.color}`}>{isLoading ? '--' : item.value}</p>
              </div>
            ))}
          </div>
        </PageHeader>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {overviewCards.map((card) => (
            <OverviewMetricProgressCard key={card.label} metric={card} isLoading={isLoading} />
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
                  color: 'text-warning',
                  url: '/admin/issues?status=ACTIVE',
                },
                {
                  label: 'Community Votes',
                  value: dashboard.totalVotes,
                  detail: 'Student support signals across issues',
                  icon: BarChart3,
                  color: 'text-info',
                  url: '/admin/issues',
                },
                {
                  label: 'Verification',
                  value: dashboard.verification,
                  detail: 'Waiting for student confirmation',
                  icon: ShieldCheck,
                  color: 'text-primary',
                  url: '/admin/issues?status=VERIFICATION',
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    onClick={() => router.push(item.url)}
                    className="rounded-lg border border-border bg-card p-5 shadow-sm cursor-pointer hover:border-primary/30 transition-all duration-300 group flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <p className="text-[13px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">{item.label}</p>
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary ring-1 ring-border">
                        <Icon className={`h-4 w-4 ${item.color}`} />
                      </div>
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-foreground">{isLoading ? '--' : item.value}</p>
                      <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{item.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <RecentIssues
              title="Live Reports Feed"
              subtitle="Recent issues reported by students"
              issues={dashboard.recentReports}
              onIssueClick={(id) => router.push(`/admin/issues/${id}`)}
              showDepartment={false}
            />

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
                          <p className="truncate text-[13px] font-medium text-foreground group-hover:text-primary transition-colors">{department}</p>
                          <p className="text-[12px] font-semibold text-muted-foreground">{stats.total} total</p>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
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
            <CalendarWidget activityLevels={activityLevels} visibleMonth={visibleMonth} onMonthChange={setVisibleMonth} />

            <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="text-[13px] font-medium text-muted-foreground">Quick Admin Commands</p>
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={() => router.push('/admin/assignments')}
                  variant="outline"
                  className="text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
                >
                  🚀 <span className="truncate">Assign Issues</span>
                </Button>
                <Button
                  onClick={() => router.push('/admin/announcements')}
                  variant="outline"
                  className="text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
                >
                  📢 <span className="truncate">Broadcast Alert</span>
                </Button>
                <Button
                  onClick={() => router.push('/admin/departments')}
                  variant="outline"
                  className="text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
                >
                  👥 <span className="truncate">Manage Teams</span>
                </Button>
                <Button
                  onClick={() => router.push('/admin/settings')}
                  variant="outline"
                  className="text-xs font-medium h-10 w-full flex items-center justify-start gap-2 cursor-pointer hover:bg-secondary/80 transition-colors"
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

            <ImpactWidget issues={sortedIssues} />
          </div>
        </div>
      </div>
    </div>
  );
}
