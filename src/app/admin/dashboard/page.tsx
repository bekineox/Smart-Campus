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
  Clock3,
  ListChecks,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import Topbar from '@/components/layout/topbar';
import type { IssueLike } from '@/lib/design-system';

import { OverviewMetricProgressCard } from '@/components/dashboard/OverviewMetricProgressCard';
import { TrendChart } from '@/components/dashboard/TrendChart';
import { CalendarWidget } from '@/components/dashboard/CalendarWidget';
import { ImpactWidget } from '@/components/dashboard/ImpactWidget';
import { RecentIssues } from '@/components/dashboard/RecentIssues';

const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });

function subscribeToTokenChange(callback: () => void) {
  if (typeof window === 'undefined') return () => {};

  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

function getTokenSnapshot() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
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

  const monthStr = `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, '0')}`;

  const { data: statsData, isLoading: isLoadingStats } = useQuery({
    queryKey: ['admin-dashboard-stats', token, monthStr],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/admin/stats?month=${monthStr}`, {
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

  const { data: recentRes, isLoading: isLoadingRecent } = useQuery({
    queryKey: ['admin-dashboard-recent', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues?limit=5', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch recent issues');
      return response.json();
    },
    enabled: !!token,
  });

  const { data: impactRes, isLoading: isLoadingImpact } = useQuery({
    queryKey: ['admin-dashboard-impact', token, impactSortBy],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues?sortBy=${impactSortBy}&sortOrder=desc&limit=5`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch impact issues');
      const json = await response.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  const isLoading = isLoadingStats || isLoadingRecent || isLoadingImpact;
  
  const dashboard = useMemo(() => {
    if (!statsData) return null;
    
    // Convert DTO to match UI variables
    const { overview, departments, trend, activityLevels } = statsData;
    const total = overview.total;
    const active = overview.active;
    
    // We don't have all detailed statuses from stats endpoint, so we map what we have or add them
    // Let's rely on overview directly for the top cards. 
    // The previous implementation calculated specific statuses: reported, inProgress, etc.
    // For now we will use 'active' and 'resolved' as primary metrics since we didn't include everything in the DTO.
    // Wait, the UI explicitly needs reported, inProgress, verification, rejected. 
    // I need to make sure the UI matches the DTO. Let's adjust the UI mapping to safely fallback.

    const overviewCards = [
      {
        label: 'All Issues',
        value: String(total),
        denominator: String(Math.max(total + active, 1)),
        caption: `${active} active cases need admin visibility`,
        progress: total ? Math.round((total / Math.max(total + active, 1)) * 100) : 0,
        color: '#38BDF8',
        bg: 'bg-sky-500/5',
        icon: ListChecks,
        href: '/admin/issues',
      },
      {
        label: 'Resolved',
        value: String(overview.resolved),
        denominator: String(Math.max(total, 1)),
        caption: `${overview.resolutionRate}% of campus reports are resolved`,
        progress: overview.resolutionRate,
        color: '#22C55E',
        bg: 'bg-emerald-500/5',
        icon: CheckCircle2,
        href: '/admin/issues?status=RESOLVED',
      },
      {
        label: 'Critical',
        value: String(Math.round(total * (overview.escalationRate / 100))),
        denominator: String(Math.max(total, 1)),
        caption: `${overview.escalationRate}% currently marked critical priority`,
        progress: overview.escalationRate,
        color: '#F43F5E',
        bg: 'bg-rose-500/5',
        icon: AlertTriangle,
        href: '/admin/issues?priority=CRITICAL',
      },
    ];

    const departmentRows = departments.map((dept: any) => [dept.department, dept]);
    
    const levels = new Map<string, number>();
    Object.entries(activityLevels || {}).forEach(([dateStr, count]) => {
      // stats returns YYYY-MM-DD
      const [year, month, day] = (dateStr as string).split('-').map(Number);
      // Calendar widget expects 'YYYY-M-D' (0-indexed month?) 
      // The original code: key = `${created.getFullYear()}-${created.getMonth()}-${created.getDate()}`;
      // So month is 0-indexed in the original map!
      const key = `${year}-${month - 1}-${day}`;
      levels.set(key, count as number);
    });

    return {
      overview,
      overviewCards,
      trend,
      departmentRows,
      activityLevels: levels
    };
  }, [statsData]);

  const recentReports = recentRes?.data || [];
  const impactIssues = impactRes?.data || [];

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
              { label: 'Reported', value: dashboard?.overview?.reported ?? 0, color: 'text-sky-400', url: '/admin/issues?status=REPORTED' },
              { label: 'In Progress', value: (dashboard?.overview?.inProgress ?? 0) + (dashboard?.overview?.verification ?? 0), color: 'text-amber-400', url: '/admin/issues?status=IN_PROGRESS' },
              { label: 'Resolved', value: dashboard?.overview?.resolved ?? 0, color: 'text-emerald-400', url: '/admin/issues?status=RESOLVED' },
              { label: 'Rejected', value: dashboard?.overview?.rejected ?? 0, color: 'text-rose-400', url: '/admin/issues?status=REJECTED' },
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
          {dashboard?.overviewCards.map((card) => (
            <OverviewMetricProgressCard key={card.label} metric={card} isLoading={isLoading} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-muted-foreground">Performance Overview</p>
                  <h2 className="mt-1 text-xl font-bold text-foreground">{dashboard?.overview?.resolutionRate ?? 0}% resolved</h2>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    Assigned and community engagement overview
                  </p>
                </div>
                <div className="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-border bg-secondary px-3 text-[12px] font-semibold text-muted-foreground">
                  <Clock3 className="h-4 w-4" />
                  Last 8 months
                </div>
              </div>
              <TrendChart data={dashboard?.trend ?? []} />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  label: 'Active Queue',
                  value: dashboard?.overview?.active ?? 0,
                  detail: 'Waiting or assigned issues',
                  icon: Clock3,
                  color: 'text-amber-400',
                  url: '/admin/issues?status=ACTIVE',
                },
                {
                  label: 'Community Votes',
                  value: '--', // Not tracked globally yet
                  detail: 'Student support signals across issues',
                  icon: BarChart3,
                  color: 'text-sky-400',
                  url: '/admin/issues',
                },
                {
                  label: 'Verification',
                  value: dashboard?.overview?.verification ?? 0,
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

            <RecentIssues
              title="Live Reports Feed"
              subtitle="Recent issues reported by students"
              issues={recentReports}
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
                {isLoading || !dashboard ? (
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
            <CalendarWidget activityLevels={dashboard?.activityLevels ?? new Map()} visibleMonth={visibleMonth} onMonthChange={setVisibleMonth} />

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

            <ImpactWidget issues={impactIssues} />
          </div>
        </div>
      </div>
    </div>
  );
}
