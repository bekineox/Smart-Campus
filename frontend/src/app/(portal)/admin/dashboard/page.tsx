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
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { OverviewMetricCard } from '@/features/dashboard/components/OverviewMetricCard';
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

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              University Operations Center
            </p>
            <PageHeaderHeading className="mt-1">
              Executive Operations Dashboard
            </PageHeaderHeading>
            <PageHeaderDescription>
              Real-time campus maintenance volume, SLA health, and departmental accountability.
            </PageHeaderDescription>
          </div>

          <PageHeaderActions className="flex-wrap">
            <Link href="/admin/assignments">
              <Button variant="outline" className="h-9">
                Assign Queue ({dashboard.unassigned ?? 0})
              </Button>
            </Link>
            <Link href="/admin/analytics">
              <Button className="h-9">
                View Analytics
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {/* Issue Lifecycle Strip */}
        <section aria-label="Campus issue lifecycle breakdown" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Reported', value: dashboard.reported, href: '/admin/issues?status=REPORTED', dot: 'bg-primary' },
            { label: 'Assigned', value: dashboard.assigned, href: '/admin/issues?status=ASSIGNED', dot: 'bg-[#235347] dark:bg-[#8EB69B]' },
            { label: 'In Progress', value: dashboard.inProgress, href: '/admin/issues?status=IN_PROGRESS', dot: 'bg-amber-600 dark:bg-amber-400' },
            { label: 'Verification', value: dashboard.verification, href: '/admin/issues?status=VERIFICATION', dot: 'bg-teal-600 dark:bg-[#7FE0C7]' },
            { label: 'Resolved', value: dashboard.resolved, href: '/admin/issues?status=RESOLVED', dot: 'bg-emerald-600 dark:bg-emerald-400' },
            { label: 'Rejected', value: dashboard.rejected, href: '/admin/issues?status=REJECTED', dot: 'bg-rose-600 dark:bg-rose-400' },
          ].map((stage) => (
            <Link
              key={stage.label}
              href={stage.href}
              className="group rounded-xl border border-border bg-card px-4 py-3 shadow-card transition-colors hover:border-[var(--surface-mint-border)] hover:bg-[var(--surface-mint)]/45"
            >
              <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground group-hover:text-foreground">
                <span className={`h-2 w-2 rounded-full ${stage.dot}`} aria-hidden="true" />
                {stage.label}
              </div>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
                {isLoading ? '—' : stage.value}
              </p>
            </Link>
          ))}
        </section>

        {/* Primary Executive KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {overviewCards.map((card, index) => (
            <OverviewMetricCard
              key={card.label}
              metric={card}
              variant={index === 0 ? 'mint' : 'default'}
              isLoading={isLoading}
            />
          ))}
        </div>

        <ChronicFaultAlertsCard portal="admin" enabled={true} />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-6">
            {/* Monthly Volume & Resolution Performance */}
            <Card className="py-0">
              <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                    Resolution & Volume Trend
                  </h2>
                  <p className="mt-0.5 text-[12px] text-muted-foreground tabular-nums">
                    {dashboard.resolutionRate}% campus resolution rate · {dashboard.assignmentRate}% assigned · avg. {avgResolutionLabel} to resolve
                  </p>
                </div>
                <div className="inline-flex h-8 items-center gap-1.5 self-start rounded-lg border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/55 px-2.5 text-[11px] font-medium text-secondary-foreground">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Last 8 months
                </div>
              </div>
              <CardContent className="p-5">
                <TrendChart data={dashboard.trend} />
              </CardContent>
            </Card>

            {/* Department Performance */}
            <DepartmentWorkloadWidget
              departmentRows={dashboard.departmentRows}
              departmentPerformance={dashboard.departmentPerformance}
              isLoading={isLoading}
            />

            {/* Issue Distribution by Category */}
            <Card className="py-0">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                    Issue Distribution by Category
                  </h2>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Share of total reported campus issues across facility domains
                  </p>
                </div>
                <Layers className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <CardContent className="p-5">
                {isLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="h-6 animate-pulse rounded bg-secondary" />
                    ))}
                  </div>
                ) : categoryEntries.length === 0 ? (
                  <p className="py-6 text-center text-[13px] text-muted-foreground">
                    No category data recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {categoryEntries.map(([category, count]) => {
                      const pct = dashboard.total
                        ? Math.round((count / dashboard.total) * 100)
                        : 0;
                      return (
                        <Link
                          key={category}
                          href={`/admin/issues?category=${category}`}
                          className="group -mx-2 block rounded-lg px-2 py-1.5 transition-colors hover:bg-[var(--surface-mint)]/45"
                        >
                          <div className="flex items-center justify-between text-[12.5px]">
                            <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                              {getCategoryLabel(category)}
                            </span>
                            <span className="tabular-nums text-muted-foreground">
                              <span className="font-semibold text-foreground">{count}</span> ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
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

            {/* Live Reports Feed */}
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
                  className="text-[12px] font-medium text-primary hover:underline"
                >
                  All issues
                </Link>
              }
            />
          </div>

          <div className="space-y-6">
            {/* Attention Queue: Critical & Oldest Active */}
            <RecentIssues
              title="Priority Attention Queue"
              subtitle="Highest-priority and longest-open unresolved issues"
              emptyMessage="No open issues currently require urgent escalation."
              issues={dashboard.attentionIssues ?? []}
              getRouteUrl={(id) => `/admin/issues/${id}`}
              showDepartment={true}
              isLoading={isLoading}
              headerAction={
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {dashboard.critical} critical
                </span>
              }
            />

            {/* High Impact Issues */}
            <ImpactWidget
              issues={sortedIssues}
              isLoading={isLoading}
              sortBy={impactSortBy}
              onSortChange={setImpactSortBy}
              getRouteUrl={(id) => `/admin/issues/${id}`}
            />

            {/* Recent Administrative Activity */}
            <Card className="py-0">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                    Recent Administrative Activity
                  </h2>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Verified system &amp; governance audit trail
                  </p>
                </div>
                <Link
                  href="/admin/audit-logs"
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                >
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  View full trail
                </Link>
              </div>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="divide-y divide-border/60">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="space-y-1.5 px-5 py-3">
                        <div className="h-3.5 w-2/3 animate-pulse rounded bg-secondary" />
                        <div className="h-3 w-1/3 animate-pulse rounded bg-secondary" />
                      </div>
                    ))}
                  </div>
                ) : recentActivity.length === 0 ? (
                  <p className="px-5 py-8 text-center text-[12.5px] text-muted-foreground">
                    No administrative actions logged yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {recentActivity.map((log) => (
                      <li key={log.id} className="px-5 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[12.5px] font-medium text-foreground">
                            {formatAuditAction(log.action)}
                          </p>
                          <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                            {formatRelativeTime(log.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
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
