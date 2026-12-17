'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Clock3,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { KpiStrip } from '@/features/dashboard/components/KpiStrip';
import { TrendChart } from '@/features/dashboard/components/TrendChart';
import { ImpactWidget } from '@/features/dashboard/components/ImpactWidget';
import { RecentIssues } from '@/features/dashboard/components/RecentIssues';
import { DepartmentWorkloadWidget } from '@/features/dashboard/components/DepartmentWorkloadWidget';
import { QuickAdminCommandsWidget } from '@/features/dashboard/components/QuickAdminCommandsWidget';
import { ChronicFaultAlertsCard } from '@/features/preventive/components/ChronicFaultAlertsCard';
import type { AuditActivityItem } from '@/features/dashboard/components/types';
import { useAdminDashboard } from '@/features/dashboard/hooks/use-admin-dashboard';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';
import { formatRelativeTime } from '@/lib/utils';

function formatAuditAction(action: string): string {
  return action
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AdminDashboardPage() {
  const { allCategories, getCategoryLabel } = useIssueCategories();
  const {
    dashboard,
    isLoading,
    overviewCards,
    avgResolutionLabel,
    sortedIssues,
    impactSortBy,
    setImpactSortBy,
  } = useAdminDashboard();

  const mergedByCategory: Record<string, number> = {};
  for (const cat of allCategories) {
    mergedByCategory[cat.value] = 0;
  }
  for (const [k, v] of Object.entries((dashboard.byCategory ?? {}) as Record<string, number>)) {
    mergedByCategory[k] = Number(v) || 0;
  }

  const categoryEntries = Object.entries(mergedByCategory).sort(([, a], [, b]) => b - a);
  const recentActivity: AuditActivityItem[] = dashboard.recentActivity ?? [];
  const trendOpenedSeries = (dashboard.trend ?? []).map((t: { opened: number }) => t.opened);
  const trendResolvedSeries = (dashboard.trend ?? []).map((t: { resolved: number }) => t.resolved);

  const kpiItems = overviewCards.map((card, index) => ({
    label: card.label,
    value: card.value,
    subtitle: card.subtitle,
    icon: card.icon,
    iconClassName: index === 0 ? 'text-[var(--accent-signal)]' : card.color,
    href: card.href,
    sparkline:
      index === 0 && trendOpenedSeries.length >= 2
        ? trendOpenedSeries
        : index === 3 && trendResolvedSeries.length >= 2
          ? trendResolvedSeries
          : undefined,
    sparklineColor: index === 3 ? '#10B981' : 'var(--accent-signal)',
  }));

  const lifecycleStages = [
    { label: 'Reported', value: dashboard.reported, href: '/admin/issues?status=REPORTED', dot: 'bg-[var(--accent-signal)]', pulse: true },
    { label: 'Assigned', value: dashboard.assigned, href: '/admin/issues?status=ASSIGNED', dot: 'bg-indigo-500 dark:bg-indigo-400' },
    { label: 'In Progress', value: dashboard.inProgress, href: '/admin/issues?status=IN_PROGRESS', dot: 'bg-amber-500 dark:bg-amber-400', pulse: true },
    { label: 'Verification', value: dashboard.verification, href: '/admin/issues?status=VERIFICATION', dot: 'bg-sky-500 dark:bg-sky-400' },
    { label: 'Resolved', value: dashboard.resolved, href: '/admin/issues?status=RESOLVED', dot: 'bg-emerald-600 dark:bg-emerald-400' },
    { label: 'Rejected', value: dashboard.rejected, href: '/admin/issues?status=REJECTED', dot: 'bg-rose-600 dark:bg-rose-400' },
  ];

  return (
    <div className="min-h-screen">
      <PageTopbar />
      <PageContainer>
        <PageHeader>
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--accent-signal-foreground)]">
              University Operations Center
            </p>
            <PageHeaderHeading className="mt-1">
              Executive Operations Dashboard
            </PageHeaderHeading>
            <PageHeaderDescription>
              Real-time campus maintenance volume, SLA health, and departmental accountability.
            </PageHeaderDescription>
          </div>

          <PageHeaderActions>
            <Link href="/admin/assignments">
              <Button variant="outline" size="sm">
                Assign Queue ({dashboard.unassigned ?? 0})
              </Button>
            </Link>
            <Link href="/admin/analytics">
              <Button size="sm">
                View Analytics
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {/* Unified Border-Grid Primary Executive KPI Strip */}
        <KpiStrip items={kpiItems} isLoading={isLoading} />

        {/* Unified Border-Grid Issue Lifecycle Strip */}
        <section
          aria-label="Campus issue lifecycle breakdown"
          className="mica-surface grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-lg sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0"
        >
          {lifecycleStages.map((stage) => (
            <Link
              key={stage.label}
              href={stage.href}
              className="group block px-4 py-3 transition-colors duration-150 hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <div className="flex items-center gap-2 text-[11.5px] font-medium text-muted-foreground group-hover:text-foreground">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${stage.dot} ${stage.pulse ? 'motion-safe:animate-pulse' : ''}`}
                  aria-hidden="true"
                />
                {stage.label}
              </div>
              <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-foreground">
                {isLoading ? '—' : stage.value}
              </p>
            </Link>
          ))}
        </section>

        <ChronicFaultAlertsCard portal="admin" enabled={true} />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-5">
            {/* Monthly Volume & Resolution Telemetry */}
            <Card className="py-0">
              <div className="flex flex-col gap-2.5 border-b border-border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Resolution &amp; Volume Telemetry
                  </h2>
                  <p className="mt-0.5 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                    {dashboard.resolutionRate}% resolved · {dashboard.assignmentRate}% assigned · avg {avgResolutionLabel}
                  </p>
                </div>
                <div className="inline-flex h-7 items-center gap-1.5 self-start rounded-md border border-border bg-secondary/70 px-2.5 font-mono text-[11px] font-medium text-muted-foreground">
                  <Clock3 className="h-3 w-3" aria-hidden="true" />
                  Last 8 months
                </div>
              </div>
              <CardContent className="p-4">
                <TrendChart data={dashboard.trend} />
              </CardContent>
            </Card>

            <DepartmentWorkloadWidget
              departmentRows={dashboard.departmentRows}
              departmentPerformance={dashboard.departmentPerformance}
              isLoading={isLoading}
            />

            {/* Issue Distribution by Category */}
            <Card className="py-0">
              <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5">
                <div>
                  <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Issue Distribution by Category
                  </h2>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Share of total reported campus issues across facility domains
                  </p>
                </div>
                <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <CardContent className="p-4">
                {isLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="h-6 animate-pulse rounded bg-muted" />
                    ))}
                  </div>
                ) : categoryEntries.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-muted-foreground">
                    No category data recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {categoryEntries.map(([category, count]) => {
                      const pct = dashboard.total
                        ? Math.round((count / dashboard.total) * 100)
                        : 0;
                      return (
                        <Link
                          key={category}
                          href={`/admin/issues?category=${category}`}
                          className="group -mx-2 block rounded-md px-2 py-1.5 transition-colors hover:bg-[var(--surface-hover)]"
                        >
                          <div className="flex items-center justify-between text-[12.5px]">
                            <span className="font-medium text-foreground transition-colors group-hover:text-[var(--accent-signal-foreground)]">
                              {getCategoryLabel(category)}
                            </span>
                            <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                              <span className="font-semibold text-foreground">{count}</span> ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-[var(--accent-signal)] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <RecentIssues
              title="Recent Student Reports"
              subtitle="Latest submissions across campus"
              issues={dashboard.recentReports}
              getRouteUrl={(id) => `/admin/issues/${id}`}
              showDepartment={true}
              isLoading={isLoading}
              headerAction={
                <Link
                  href="/admin/issues"
                  className="text-[12px] font-medium text-[var(--accent-signal-foreground)] hover:underline"
                >
                  All issues
                </Link>
              }
            />
          </div>

          <div className="space-y-5">
            <RecentIssues
              title="Priority Attention Queue"
              subtitle="Highest-priority and longest-open unresolved issues"
              emptyMessage="No open issues currently require urgent escalation."
              issues={dashboard.attentionIssues ?? []}
              getRouteUrl={(id) => `/admin/issues/${id}`}
              showDepartment={true}
              isLoading={isLoading}
              headerAction={
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--color-status-critical-fg)]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {dashboard.critical} critical
                </span>
              }
            />

            <ImpactWidget
              issues={sortedIssues}
              isLoading={isLoading}
              sortBy={impactSortBy}
              onSortChange={setImpactSortBy}
              getRouteUrl={(id) => `/admin/issues/${id}`}
            />

            <Card className="py-0">
              <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5">
                <div>
                  <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                    Recent Administrative Activity
                  </h2>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Verified system &amp; governance audit trail
                  </p>
                </div>
                <Link
                  href="/admin/audit-logs"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-signal-foreground)] hover:underline"
                >
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  Full trail
                </Link>
              </div>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="divide-y divide-border">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="space-y-1.5 px-4 py-3">
                        <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
                        <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                      </div>
                    ))}
                  </div>
                ) : recentActivity.length === 0 ? (
                  <p className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">
                    No administrative actions logged yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {recentActivity.map((log) => (
                      <li key={log.id} className="px-4 py-2.5 transition-colors hover:bg-[var(--surface-hover)]">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[12.5px] font-medium text-foreground">
                            {formatAuditAction(log.action)}
                          </p>
                          <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                            {formatRelativeTime(log.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                          {log.actor?.name ?? 'System'} ({log.actor?.role ?? 'SYSTEM'}) · {log.targetType}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <QuickAdminCommandsWidget />
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
