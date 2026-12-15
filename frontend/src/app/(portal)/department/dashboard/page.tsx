'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Inbox,
  Timer,
  X,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { OverviewMetricCard } from '@/features/dashboard/components/OverviewMetricCard';
import { RecentIssues } from '@/features/dashboard/components/RecentIssues';
import { ChronicFaultAlertsCard } from '@/features/preventive/components/ChronicFaultAlertsCard';
import { DashboardFieldRouteCard } from '@/features/issues/components/DashboardFieldRouteCard';
import {
  ShiftRunSheetModal,
  ShiftRunSheetPrintView,
} from '@/features/issues/components/ShiftRunSheet';
import { ShiftAvailabilityMenu } from '@/features/departments/components/ShiftAvailabilityMenu';
import { DueSoonRescueWidget } from '@/features/departments/components/DueSoonRescueWidget';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type { RouteIssueInput } from '@/features/issues/utils/field-route';
import type { SlaTargetHoursMap } from '@/features/issues/utils/sla';
import type { StaffAvailability } from '@/shared';
import {
  formatResolutionDuration,
  type DashboardMetric,
} from '@/features/dashboard/components/types';

export default function DepartmentDashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isRunSheetOpen, setIsRunSheetOpen] = useState(false);
  const [runSheetScopeOverride, setRunSheetScopeOverride] = useState<'mine' | 'all' | null>(null);
  const [routeActionError, setRouteActionError] = useState<string | null>(null);
  const [routeActionSuccess, setRouteActionSuccess] = useState<string | null>(null);

  // Auth is handled by the department layout's verifySession.
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['department-dashboard'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/department');

      if (!response.ok) {
        if (response.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch stats');
      }

      return response.json();
    },
  });

  const { data: userProfile } = useQuery<{
    id?: string;
    name?: string | null;
    isManager?: boolean;
    availability?: StaffAvailability;
    department?: { name?: string } | null;
  }>({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile');
      if (!response.ok) return {};
      return response.json();
    },
  });

  const startWorkMutation = useMutation({
    mutationFn: async (issueId: string) => {
      setRouteActionError(null);
      const response = await fetchWithAuth(`/api/issues/${issueId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'IN_PROGRESS' }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to start work');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
    },
    onError: (err: Error) => setRouteActionError(err.message),
  });

  const isManager = Boolean(userProfile?.isManager);

  const { data: staffMembers = [] } = useQuery<StaffWorkloadMember[]>({
    queryKey: ['department-staff-members'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/users/department-staff');
      if (!response.ok) return [];
      return response.json();
    },
    enabled: isManager,
  });

  const rescueDispatchMutation = useMutation({
    mutationFn: async ({
      issueId,
      assignedStaffId,
      helperStaffIds,
    }: {
      issueId: string;
      assignedStaffId?: string | null;
      helperStaffIds?: string[];
    }) => {
      setRouteActionError(null);
      setRouteActionSuccess(null);
      const body: Record<string, unknown> = {};
      if (assignedStaffId !== undefined) body.assignedStaffId = assignedStaffId || null;
      if (helperStaffIds !== undefined) body.helperStaffIds = helperStaffIds;

      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update rescue dispatch');
      }
      return response.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff-members'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      setRouteActionSuccess(
        variables.helperStaffIds !== undefined
          ? 'Added assisting crew member to at-risk ticket.'
          : 'Reassigned lead technician on at-risk ticket.'
      );
    },
    onError: (err: Error) => setRouteActionError(err.message),
  });

  const stats = dashboardData || {};
  const analytics = stats.analytics || {};
  const activeIssues = stats.activeIssues || [];
  const slaTargets: SlaTargetHoursMap | null = stats.slaTargets ?? null;
  const dueSoonIssues: RouteIssueInput[] = stats.dueSoonIssues ?? [];
  const routeIssues: RouteIssueInput[] = useMemo(
    () => stats.routeIssues ?? stats.activeIssues ?? [],
    [stats.routeIssues, stats.activeIssues]
  );
  const hasPersonalAssigned = useMemo(
    () =>
      routeIssues.some(
        (i) =>
          (i.assignedStaffId || i.assignedStaff?.id) === userProfile?.id ||
          i.helpers?.some((h) => h.userId === userProfile?.id)
      ),
    [routeIssues, userProfile?.id]
  );
  const effectiveRunSheetScope: 'mine' | 'all' =
    runSheetScopeOverride ?? (isManager && !hasPersonalAssigned ? 'all' : 'mine');

  const awaitingAction: number = stats.awaitingAction ?? 0;
  const inProgress: number = stats.inProgress ?? 0;
  const verification: number = stats.verification ?? 0;
  const resolvedTotal: number = stats.resolvedTotal ?? analytics.resolvedIssues ?? 0;
  const campusReported: number = stats.campusReported ?? 0;
  const criticalHigh: number = stats.criticalHigh ?? 0;
  const overdue: number = stats.overdue ?? 0;
  const resolvedThisMonth: number = stats.resolvedThisMonth ?? 0;

  const avgResolutionLabel = formatResolutionDuration(
    analytics.averageResolutionTimeMs ?? 0
  );
  const ratingsCount: number = analytics.ratingsCount ?? 0;
  const satisfactionLabel =
    ratingsCount > 0
      ? `${analytics.studentSatisfaction ?? 0}%`
      : '—';

  const kpiCards: DashboardMetric[] = [
    {
      label: 'Awaiting Action',
      value: awaitingAction,
      icon: Inbox,
      color: 'text-primary dark:text-[#7FE0C7]',
      bg: 'bg-[var(--surface-mint)]',
      subtitle: `${stats.assigned ?? 0} total handled in scope`,
      href: '/department/issues?status=ASSIGNED',
    },
    {
      label: 'In Progress',
      value: inProgress,
      icon: Clock,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-500/10',
      subtitle: `${verification} awaiting student verification`,
      href: '/department/issues?tab=in_progress',
    },
    {
      label: 'Critical & High Priority',
      value: criticalHigh,
      icon: AlertCircle,
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-500/10',
      subtitle: `${overdue} overdue (>7 days without update)`,
      href: '/department/issues?tab=overdue',
    },
    {
      label: 'Resolved This Month',
      value: resolvedThisMonth,
      icon: CheckCircle2,
      color: 'text-[var(--color-status-resolved-fg)]',
      bg: 'bg-[var(--color-status-resolved)]',
      subtitle: `${resolvedTotal} completed all-time`,
      href: '/department/issues?tab=resolved',
    },
  ];

  const lifecycleStages = [
    {
      step: '01',
      label: 'Reported',
      count: campusReported,
      hint: isManager ? 'Department intake' : 'Open in dept pool',
      href: isManager ? '/department/issues?status=REPORTED' : '/department/issues?tab=pool',
      dot: 'bg-primary',
    },
    {
      step: '02',
      label: 'Assigned',
      count: awaitingAction,
      hint: 'Ready to start',
      href: '/department/issues?status=ASSIGNED',
      dot: 'bg-[#235347] dark:bg-[#8EB69B]',
    },
    {
      step: '03',
      label: 'In Progress',
      count: inProgress,
      hint: 'Active work',
      href: '/department/issues?status=IN_PROGRESS',
      dot: 'bg-amber-600 dark:bg-amber-400',
    },
    {
      step: '04',
      label: 'Resolved',
      count: resolvedTotal,
      hint: `${verification} in verification`,
      href: '/department/issues?status=RESOLVED',
      dot: 'bg-emerald-600 dark:bg-emerald-400',
    },
  ];

  const scoreboard: Array<{
    id: string;
    name: string | null;
    resolvedCount: number;
    averageRating: number | null;
    ratingsCount: number;
  }> = analytics.scoreboard ?? [];

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <div className="print:hidden">
        <Topbar />
      </div>
      <PageContainer className="space-y-6">
        <div className="space-y-6 print:hidden">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Department Operations
            </p>
            <PageHeaderHeading className="mt-1">
              Department Workflow & Queue
            </PageHeaderHeading>
            <PageHeaderDescription>
              Prioritize assigned campus work orders, resolve SLA-sensitive tasks, and monitor response speed.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            {userProfile?.id && (
              <ShiftAvailabilityMenu
                availability={userProfile.availability ?? 'AVAILABLE'}
                onSuccessMessage={(msg) => {
                  setRouteActionError(null);
                  setRouteActionSuccess(msg);
                }}
                onErrorMessage={(msg) => {
                  setRouteActionSuccess(null);
                  setRouteActionError(msg);
                }}
              />
            )}
            <Button
              type="button"
              variant="outline"
              className="h-9 gap-1.5 font-semibold"
              disabled={isLoading || routeIssues.length === 0}
              onClick={() => setIsRunSheetOpen(true)}
            >
              <ClipboardList className="h-3.5 w-3.5 text-primary" />
              My Shift Run Sheet
            </Button>
            {isManager ? (
              <Link href="/department/team">
                <Button variant="outline" className="h-9">
                  Team &amp; Workload
                </Button>
              </Link>
            ) : (
              <Link href="/department/analytics">
                <Button variant="outline" className="h-9">
                  My Analytics
                </Button>
              </Link>
            )}
            <Link href="/department/issues">
              <Button className="h-9">
                Open Work Queue
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {/* Visual Issue Lifecycle */}
        <Card className="py-0">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
              Issue Resolution Lifecycle
            </p>
            <span className="text-[11px] text-muted-foreground">
              Click any stage to filter queue
            </span>
          </div>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {lifecycleStages.map((stage, idx) => (
                <Link
                  key={stage.label}
                  href={stage.href}
                  className="group relative flex items-center justify-between rounded-xl border border-border bg-secondary/25 px-4 py-3 transition-colors hover:border-[var(--surface-mint-border)] hover:bg-[var(--surface-mint)]/55"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                      <span className={`h-2 w-2 rounded-full ${stage.dot}`} aria-hidden="true" />
                      <span className="tabular-nums">{stage.step}</span>
                      <span>{stage.label}</span>
                    </div>
                    <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                      {isLoading ? '—' : stage.count}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {stage.hint}
                    </p>
                  </div>
                  {idx < lifecycleStages.length - 1 && (
                    <ArrowRight
                      className="hidden h-4 w-4 shrink-0 text-muted-foreground/50 lg:block"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Operational KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card, index) => (
            <OverviewMetricCard
              key={card.label}
              metric={card}
              variant={index === 0 ? 'mint' : 'default'}
              isLoading={isLoading}
            />
          ))}
        </div>

        {/* Recurring Fault / Preventive Suggestions (Managers only, hidden when clear) */}
        <ChronicFaultAlertsCard portal="department" enabled={isManager} />

        {routeActionSuccess && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--surface-mint-border)]/60 bg-[var(--surface-mint)]/60 px-4 py-2.5 text-[13px] font-medium text-[var(--color-status-open-fg)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-[#7FE0C7]"
          >
            <span className="inline-flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" />
              {routeActionSuccess}
            </span>
            <button
              type="button"
              onClick={() => setRouteActionSuccess(null)}
              className="rounded p-1 hover:bg-[var(--surface-mint-border)]/20"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {routeActionError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-2.5 text-[13px] font-medium text-destructive"
          >
            <span>{routeActionError}</span>
            <button
              type="button"
              onClick={() => setRouteActionError(null)}
              className="rounded p-1 hover:bg-destructive/15"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Manager Due-Soon SLA Rescue Queue */}
        {isManager && (
          <DueSoonRescueWidget
            issues={dueSoonIssues}
            slaTargets={slaTargets}
            staffMembers={staffMembers}
            isLoading={isLoading}
            updatingIssueId={
              rescueDispatchMutation.isPending
                ? rescueDispatchMutation.variables?.issueId ?? null
                : null
            }
            onReassignLead={(issueId, staffId) =>
              rescueDispatchMutation.mutate({
                issueId,
                assignedStaffId: staffId || null,
              })
            }
            onAddHelper={(issueId, helperStaffIds) =>
              rescueDispatchMutation.mutate({ issueId, helperStaffIds })
            }
          />
        )}

        {/* Building-Grouped Daily Field Route */}
        <DashboardFieldRouteCard
          issues={routeIssues}
          isLoading={isLoading}
          currentUserId={userProfile?.id}
          isManager={isManager}
          updatingStatusIssueId={
            startWorkMutation.isPending ? startWorkMutation.variables ?? null : null
          }
          onStartWork={(issueId) => startWorkMutation.mutate(issueId)}
          onOpenRunSheet={() => setIsRunSheetOpen(true)}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RecentIssues
              title="Priority Action Queue"
              subtitle="Assigned, in-progress, and verification issues ordered by urgency"
              emptyMessage="No active issues currently assigned. Your queue is clear."
              issues={activeIssues}
              getRouteUrl={(id) => `/department/issues/${id}`}
              showDepartment={false}
              isLoading={isLoading}
              headerAction={
                <Link
                  href="/department/issues?status=ACTIVE"
                  className="text-[12px] font-medium text-primary hover:underline"
                >
                  Full queue
                </Link>
              }
            />
          </div>

          <div className="space-y-6">
            {/* Response Performance */}
            <Card className="py-0">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                    {isManager ? 'Department Response Performance' : 'My Response Performance'}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {isManager
                      ? 'Live service-level metrics across department issues'
                      : 'Live service-level metrics across your assigned & assisted issues'}
                  </p>
                </div>
                <Timer className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </div>
              <CardContent className="p-5 space-y-4">
                {isLoading ? (
                  <div className="space-y-3">
                    <div className="h-14 animate-pulse rounded bg-secondary" />
                    <div className="h-14 animate-pulse rounded bg-secondary" />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-border bg-secondary/35 p-3">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Avg Resolution Time
                        </p>
                        <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                          {avgResolutionLabel}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/65 p-3">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Student Satisfaction
                        </p>
                        <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                          {satisfactionLabel}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-border/70 pt-3 text-[12.5px]">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          {isManager ? 'Open Backlog' : 'My Open Tasks'}
                        </span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {analytics.openIssues ?? 0}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Verification Pending</span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {verification}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">First-Time-Fix Rate</span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {analytics.firstTimeFix?.firstTimeFixRate !== null &&
                          analytics.firstTimeFix?.firstTimeFixRate !== undefined
                            ? `${analytics.firstTimeFix.firstTimeFixRate}% (${analytics.firstTimeFix.disputedIssuesCount} disputed)`
                            : '—'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Verified Ratings</span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {ratingsCount > 0
                            ? `${Number(analytics.averageRating ?? 0).toFixed(1)}/5 (${ratingsCount})`
                            : 'No ratings yet'}
                        </span>
                      </div>
                    </div>

                    <Link href="/department/analytics" className="block pt-1">
                      <Button variant="outline" className="h-9 w-full text-[12px]">
                        <ClipboardCheck className="mr-1.5 h-3.5 w-3.5" />
                        {isManager ? 'View Department Analytics' : 'View My Analytics'}
                      </Button>
                    </Link>
                  </>
                )}
              </CardContent>
            </Card>

            {scoreboard.length > 0 && (
              <Card className="py-0">
                <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                  <h2 className="text-[14px] font-semibold text-foreground">
                    Team Resolution Breakdown
                  </h2>
                  {isManager && (
                    <Link
                      href="/department/team"
                      className="text-[12px] font-medium text-primary hover:underline"
                    >
                      Manage team
                    </Link>
                  )}
                </div>
                <CardContent className="divide-y divide-border/60 p-0">
                  {scoreboard.slice(0, 5).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between px-5 py-3 text-[12.5px] transition-colors hover:bg-[var(--surface-mint)]/30"
                    >
                      <span className="font-medium text-foreground">
                        {member.name ?? 'Staff Member'}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        <span className="font-semibold text-foreground">{member.resolvedCount}</span>{' '}
                        resolved
                        {member.averageRating !== null ? ` · ${member.averageRating}/5` : ''}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        </div>

        <ShiftRunSheetModal
          open={isRunSheetOpen}
          onOpenChange={setIsRunSheetOpen}
          issues={routeIssues}
          technicianName={userProfile?.name}
          departmentName={userProfile?.department?.name}
          currentUserId={userProfile?.id}
          isManager={isManager}
          getHref={(id) => `/department/issues/${id}`}
          updatingStatusIssueId={
            startWorkMutation.isPending ? startWorkMutation.variables ?? null : null
          }
          onStartWork={(issueId) => startWorkMutation.mutate(issueId)}
          scope={effectiveRunSheetScope}
          onScopeChange={setRunSheetScopeOverride}
        />

        <ShiftRunSheetPrintView
          issues={routeIssues}
          technicianName={userProfile?.name}
          departmentName={userProfile?.department?.name}
          currentUserId={userProfile?.id}
          scope={effectiveRunSheetScope}
        />
      </PageContainer>
    </div>
  );
}
