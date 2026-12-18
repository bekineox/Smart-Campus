'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { fetchWithAuth } from '@/lib/api';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { OverviewMetricCard } from '@/features/dashboard/components/OverviewMetricCard';
import type { DashboardMetric } from '@/features/dashboard/components/types';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type {
  ChronicFaultAlert,
  CreateSchedulePayload,
  PreventiveOverviewResponse,
  PreventiveScheduleRecord,
  UpdateSchedulePayload,
} from '../types';
import { ScheduleCheckupDialog } from './ScheduleCheckupDialog';

interface PreventiveWorkspaceProps {
  portal: 'department' | 'admin';
}

const SEVERITY_BADGE: Record<ChronicFaultAlert['severity'], { label: string; className: string }> = {
  CRITICAL_PATTERN: {
    label: 'Critical Pattern',
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  CHRONIC: {
    label: 'Chronic Fault',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
  WATCH: {
    label: 'Recurring Watch',
    className: 'border-[var(--color-status-verification-border)] bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)]',
  },
};

function formatDateLabel(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function isDueOrOverdue(nextDueAt: string) {
  const diffMs = new Date(nextDueAt).getTime() - Date.now();
  return diffMs <= 3 * 24 * 60 * 60 * 1000;
}

export function PreventiveWorkspace({ portal }: PreventiveWorkspaceProps) {
  const queryClient = useQueryClient();
  const isAdmin = portal === 'admin';
  const issueHrefPrefix = isAdmin ? '/admin/issues' : '/department/issues';

  const [windowDays, setWindowDays] = useState<number>(30);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<ChronicFaultAlert | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<PreventiveScheduleRecord | null>(null);
  const [pendingDeleteSchedule, setPendingDeleteSchedule] = useState<PreventiveScheduleRecord | null>(
    null
  );
  const [showDismissed, setShowDismissed] = useState(false);
  const [bannerSuccess, setBannerSuccess] = useState<{ text: string; issueId?: string } | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const { data: userProfile, isLoading: profileLoading } = useQuery<{
    id: string;
    role: string;
    isManager?: boolean;
    departmentId?: string | null;
  }>({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile');
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
  });

  const canAccess = isAdmin || Boolean(userProfile?.isManager);

  const { data, isLoading } = useQuery<PreventiveOverviewResponse>({
    queryKey: ['preventive-overview', portal, windowDays],
    queryFn: async () => {
      const res = await fetchWithAuth(`/api/preventive?windowDays=${windowDays}`);
      if (!res.ok) throw new Error('Failed to load preventive maintenance overview');
      return res.json();
    },
    enabled: canAccess,
  });

  const { data: staffMembers = [] } = useQuery<StaffWorkloadMember[]>({
    queryKey: ['department-staff-members'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/users/department-staff');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !isAdmin && canAccess,
  });

  const { data: departments = [] } = useQuery<Array<{ id: string; name: string; isOperational?: boolean }>>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isAdmin && canAccess,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['preventive-overview'] });
    queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
    queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CreateSchedulePayload) => {
      setDialogError(null);
      setBannerError(null);
      const res = await fetchWithAuth('/api/preventive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to save preventive schedule');
      }
      return res.json();
    },
    onSuccess: (result, variables) => {
      setDialogOpen(false);
      setSelectedAlert(null);
      invalidateAll();
      if (variables.status === 'DISMISSED') {
        setBannerSuccess({ text: 'Pattern dismissed from active alerts.' });
      } else if (result?.createdIssue) {
        setBannerSuccess({
          text: `Saved preventive schedule and created "${result.createdIssue.title}".`,
          issueId: result.createdIssue.id,
        });
      } else {
        setBannerSuccess({ text: 'Preventive maintenance schedule saved.' });
      }
    },
    onError: (err: Error) => {
      if (dialogOpen) setDialogError(err.message);
      else setBannerError(err.message);
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'ACTIVE' | 'PAUSED' }) => {
      setBannerError(null);
      const res = await fetchWithAuth(`/api/preventive/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update schedule');
      }
      return res.json();
    },
    onSuccess: () => invalidateAll(),
    onError: (err: Error) => setBannerError(err.message),
  });

  const updateScheduleMutation = useMutation({
    mutationFn: async ({ id, data: updates }: { id: string; data: UpdateSchedulePayload }) => {
      setDialogError(null);
      setBannerError(null);
      const res = await fetchWithAuth(`/api/preventive/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update preventive schedule');
      }
      return res.json();
    },
    onSuccess: (_res, vars) => {
      setDialogOpen(false);
      setEditingSchedule(null);
      invalidateAll();
      setBannerSuccess({
        text:
          vars.data.status === 'ACTIVE'
            ? 'Preventive schedule activated.'
            : 'Preventive schedule updated.',
      });
    },
    onError: (err: Error) => {
      if (dialogOpen) setDialogError(err.message);
      else setBannerError(err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({
      id,
    }: {
      id: string;
      mode?: 'delete' | 'restore-alert';
    }) => {
      setBannerError(null);
      const res = await fetchWithAuth(`/api/preventive/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to remove schedule');
      }
      return res.json();
    },
    onSuccess: (_res, vars) => {
      setPendingDeleteSchedule(null);
      invalidateAll();
      setBannerSuccess({
        text:
          vars.mode === 'restore-alert'
            ? 'Dismissed pattern restored to chronic fault monitoring.'
            : 'Removed preventive schedule.',
      });
    },
    onError: (err: Error) => {
      setPendingDeleteSchedule(null);
      setBannerError(err.message);
    },
  });

  const runNowMutation = useMutation({
    mutationFn: async (scheduleId: string) => {
      setBannerError(null);
      const res = await fetchWithAuth(`/api/preventive/${scheduleId}/run`, {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to run preventive checkup');
      }
      return res.json();
    },
    onSuccess: (result) => {
      invalidateAll();
      setBannerSuccess({
        text: `Generated preventive checkup work order "${result.issue.title}".`,
        issueId: result.issue.id,
      });
    },
    onError: (err: Error) => setBannerError(err.message),
  });

  const alerts = data?.alerts ?? [];
  const schedules: PreventiveScheduleRecord[] = data?.schedules ?? [];
  const dismissedSchedules: PreventiveScheduleRecord[] = data?.dismissedSchedules ?? [];
  const dismissedCount = data?.dismissedCount ?? dismissedSchedules.length;
  const summary = data?.summary ?? {
    alertCount: 0,
    criticalPatternCount: 0,
    activeScheduleCount: 0,
    dueSoonCount: 0,
  };

  const metrics: DashboardMetric[] = [
    {
      label: 'Chronic Alerts Detected',
      value: summary.alertCount,
      icon: Repeat,
      color: summary.alertCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--color-status-resolved-fg)]',
      bg: summary.alertCount > 0 ? 'bg-amber-500/10' : 'bg-[var(--color-status-resolved)]',
      subtitle: `Patterns in last ${windowDays} days`,
    },
    {
      label: 'Critical Patterns',
      value: summary.criticalPatternCount,
      icon: ShieldAlert,
      color: summary.criticalPatternCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-muted-foreground',
      bg: summary.criticalPatternCount > 0 ? 'bg-rose-500/10' : 'bg-secondary',
      subtitle: '3+ repeats or urgent failures',
    },
    {
      label: 'Active PM Schedules',
      value: summary.activeScheduleCount,
      icon: CalendarClock,
      color: 'text-primary dark:text-sky-300',
      bg: 'bg-muted/40',
      subtitle: 'Recurring inspection plans',
    },
    {
      label: 'Checkups Due Soon',
      value: summary.dueSoonCount,
      icon: Wrench,
      color: summary.dueSoonCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--color-status-resolved-fg)]',
      bg: summary.dueSoonCount > 0 ? 'bg-amber-500/10' : 'bg-[var(--color-status-resolved)]',
      subtitle: 'Due within the next 7 days',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar
        title="Preventive Maintenance"
        subtitle="Detect recurring failures and schedule proactive inspections"
      />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Asset Intelligence
            </p>
            <PageHeaderHeading className="mt-1">
              Recurring Fault Detector &amp; Preventive Care
            </PageHeaderHeading>
            <PageHeaderDescription>
              Automatically flags campus assets failing repeatedly so your team can schedule root-cause checkups before the next breakdown.
            </PageHeaderDescription>
          </div>
          {canAccess && (
            <PageHeaderActions>
              <select
                aria-label="Detection lookback window"
                value={windowDays}
                onChange={(e) => setWindowDays(Number(e.target.value))}
                className="h-9 rounded-lg border border-input bg-card px-2.5 text-[13px] font-medium text-foreground outline-none focus:border-primary"
              >
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
                <option value={60}>Last 60 days</option>
                <option value={90}>Last 90 days</option>
              </select>
              <Button
                type="button"
                size="sm"
                className="h-9 gap-1.5"
                onClick={() => {
                  setDialogError(null);
                  setSelectedAlert(null);
                  setEditingSchedule(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                New PM Schedule
              </Button>
            </PageHeaderActions>
          )}
        </PageHeader>

        {profileLoading ? (
          <div className="flex items-center justify-center rounded-lg border border-border bg-card py-16 text-[13px] font-medium text-muted-foreground shadow-xs">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Checking department permissions...
          </div>
        ) : !canAccess ? (
          <EmptyState
            icon={ShieldAlert}
            title="Manager access required"
            description="Preventive maintenance planning is restricted to department managers and campus administrators."
            action={
              <ButtonLink href="/department/issues" size="sm">Back to Work Queue</ButtonLink>
            }
          />
        ) : (
          <>
            {bannerError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-2.5 text-[13px] font-medium text-destructive"
              >
                <span>{bannerError}</span>
                <button
                  type="button"
                  onClick={() => setBannerError(null)}
                  aria-label="Dismiss error"
                  className="rounded p-1 hover:bg-destructive/15"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {bannerSuccess && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-status-open-fg)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-sky-300"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {bannerSuccess.text}
                </span>
                <div className="flex items-center gap-2">
                  {bannerSuccess.issueId && (
                    <Link
                      href={`${issueHrefPrefix}/${bannerSuccess.issueId}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[12px] font-semibold text-primary hover:bg-accent/50 dark:text-sky-300"
                    >
                      Open Work Order
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setBannerSuccess(null)}
                    aria-label="Dismiss message"
                    className="rounded p-1 hover:bg-[var(--surface-hover)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map((metric, index) => (
                <OverviewMetricCard
                  key={metric.label}
                  metric={metric}
                  variant={index === 2 ? 'mint' : 'default'}
                  isLoading={isLoading || profileLoading}
                />
              ))}
            </div>

            {/* Section 1: Auto-Detected Chronic Fault Alerts */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Detected Chronic Fault Patterns
                  </h2>
                  <p className="text-[12px] text-muted-foreground">
                    Locations or assets with 2+ related failure reports within the last {windowDays} days.
                  </p>
                </div>
                {dismissedCount > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowDismissed((prev) => !prev)}
                    className="h-8 gap-1.5 text-[12px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {showDismissed
                      ? `Hide Dismissed (${dismissedCount})`
                      : `View Dismissed (${dismissedCount})`}
                  </Button>
                )}
              </div>

              {isLoading ? (
                <TableSkeleton rows={3} columns={4} />
              ) : alerts.length === 0 ? (
                <Card className="py-6">
                  <CardContent className="text-center">
                    <CheckCircle2 className="mx-auto h-7 w-7 text-primary dark:text-sky-300" />
                    <p className="mt-2 text-[14px] font-semibold text-foreground">
                      No unhandled chronic faults in this window
                    </p>
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      Repeated failure patterns automatically appear here when the same campus asset breaks multiple times.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {alerts.map((alert) => {
                    const badge = SEVERITY_BADGE[alert.severity];
                    return (
                      <Card key={alert.fingerprintKey} className="py-0">
                        <CardContent className="space-y-3 p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[12px] font-semibold ${badge.className}`}
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                  {badge.label}
                                </span>
                                <span className="rounded bg-secondary px-1.5 py-0.5 text-[12px] font-semibold uppercase text-muted-foreground">
                                  {alert.category}
                                </span>
                                {alert.departmentName && (
                                  <span className="text-[12px] text-muted-foreground">
                                    · {alert.departmentName}
                                  </span>
                                )}
                              </div>
                              <h3 className="text-[14.5px] font-semibold text-foreground">
                                {alert.title}
                              </h3>
                            </div>

                            <div className="shrink-0 rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-2.5 py-1.5 text-center">
                              <p className="text-base font-bold tabular-nums text-foreground">
                                {alert.occurrences}×
                              </p>
                              <p className="text-[12px] uppercase tracking-wider text-muted-foreground">
                                in {alert.windowDays}d
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-3 text-[12px] text-muted-foreground">
                            <span>
                              Open now:{' '}
                              <strong className="text-foreground">{alert.openCount}</strong>
                            </span>
                            <span>
                              Previously resolved:{' '}
                              <strong className="text-foreground">{alert.resolvedCount}</strong>
                            </span>
                            <span>
                              Suggested cycle:{' '}
                              <strong className="text-foreground">Every {alert.suggestedIntervalDays}d</strong>
                            </span>
                          </div>

                          <div className="space-y-1 rounded-lg border border-border/70 bg-secondary/20 p-2.5">
                            <p className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Triggering Incident History
                            </p>
                            <ul className="space-y-1 text-[12px]">
                              {alert.sampleIssues.slice(0, 3).map((sample) => (
                                <li key={sample.id} className="flex items-center justify-between gap-2">
                                  <Link
                                    href={`${issueHrefPrefix}/${sample.id}`}
                                    className="truncate font-medium text-foreground hover:text-primary hover:underline"
                                  >
                                    {sample.title}
                                  </Link>
                                  <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">
                                    {formatDateLabel(sample.createdAt)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={createMutation.isPending}
                              onClick={() =>
                                createMutation.mutate({
                                  fingerprintKey: alert.fingerprintKey,
                                  title: alert.suggestedTitle,
                                  description: alert.suggestedChecklist,
                                  category: alert.category as CreateSchedulePayload['category'],
                                  priority: 'MEDIUM',
                                  location: alert.locationSummary,
                                  departmentId: alert.departmentId,
                                  intervalDays: alert.suggestedIntervalDays,
                                  sourceIssueCount: alert.occurrences,
                                  status: 'DISMISSED',
                                  createWorkOrderNow: false,
                                })
                              }
                              className="h-8 text-[12px] text-muted-foreground"
                            >
                              Dismiss
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setDialogError(null);
                                setEditingSchedule(null);
                                setSelectedAlert(alert);
                                setDialogOpen(true);
                              }}
                              className="h-8 gap-1.5 text-[12px]"
                            >
                              <CalendarClock className="h-3.5 w-3.5" />
                              Schedule Preventive Checkup
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 2: Scheduled Preventive Maintenance */}
            <section className="space-y-3">
              <div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Scheduled Preventive Inspections
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Active preventive plans — trigger an immediate inspection work order anytime or manage cadence.
                </p>
              </div>

              {isLoading ? (
                <TableSkeleton rows={4} columns={6} />
              ) : schedules.length === 0 ? (
                <EmptyState
                  icon={CalendarClock}
                  title="No preventive schedules configured yet"
                  description="Convert a chronic fault alert above or create a new schedule to track recurring facility checkups."
                  action={
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setDialogError(null);
                        setSelectedAlert(null);
                        setEditingSchedule(null);
                        setDialogOpen(true);
                      }}
                    >
                      <Plus className="mr-1.5 h-3.5 w-3.5" />
                      New PM Schedule
                    </Button>
                  }
                />
              ) : (
                <Card className="overflow-hidden py-0">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                            <th className="py-2.5 pl-5 pr-3">Inspection Plan</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">Cadence</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">Lead Technician</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">Next Due</th>
                            <th className="px-3 py-2.5 whitespace-nowrap">Status</th>
                            <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 text-[13px]">
                          {schedules.map((schedule) => {
                            const dueSoon =
                              schedule.status === 'ACTIVE' && isDueOrOverdue(schedule.nextDueAt);
                            const isRunning =
                              runNowMutation.isPending && runNowMutation.variables === schedule.id;
                            return (
                              <tr key={schedule.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                                <td className="py-3.5 pl-5 pr-3">
                                  <div className="min-w-[220px] space-y-0.5">
                                    <p className="font-medium text-foreground">{schedule.title}</p>
                                    <p className="text-[12px] text-muted-foreground">
                                      {schedule.location} · {schedule.category}
                                      {schedule.department?.name ? ` · ${schedule.department.name}` : ''}
                                      {schedule.sourceIssueCount > 0
                                        ? ` · Backed by ${schedule.sourceIssueCount} reports`
                                        : ''}
                                    </p>
                                  </div>
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap text-[13px] text-foreground">
                                  Every {schedule.intervalDays}d
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap text-[13px] text-foreground">
                                  {schedule.assignedStaff?.name ?? (
                                    <span className="text-muted-foreground">Department queue</span>
                                  )}
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap tabular-nums text-[13px]">
                                  <span
                                    className={
                                      dueSoon
                                        ? 'font-semibold text-amber-700 dark:text-amber-300'
                                        : 'text-muted-foreground'
                                    }
                                  >
                                    {formatDateLabel(schedule.nextDueAt)}
                                  </span>
                                  {schedule.lastGeneratedAt && (
                                    <span className="block text-[12px] text-muted-foreground">
                                      Last run {formatDateLabel(schedule.lastGeneratedAt)}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-3.5 whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[12px] font-semibold ${
                                      schedule.status === 'ACTIVE'
                                        ? 'border-[var(--color-status-resolved-fg)]/20 bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]'
                                        : 'border-border bg-secondary text-muted-foreground'
                                    }`}
                                  >
                                    {schedule.status}
                                  </span>
                                </td>
                                <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={isRunning}
                                      onClick={() => runNowMutation.mutate(schedule.id)}
                                      className="h-7 gap-1 px-2 text-[12px]"
                                    >
                                      {isRunning ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Wrench className="h-3 w-3" />
                                      )}
                                      Run Checkup Now
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      aria-label={`Edit ${schedule.title}`}
                                      onClick={() => {
                                        setDialogError(null);
                                        setSelectedAlert(null);
                                        setEditingSchedule(schedule);
                                        setDialogOpen(true);
                                      }}
                                      className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      aria-label={
                                        schedule.status === 'ACTIVE'
                                          ? 'Pause schedule'
                                          : 'Resume schedule'
                                      }
                                      disabled={toggleStatusMutation.isPending}
                                      onClick={() =>
                                        toggleStatusMutation.mutate({
                                          id: schedule.id,
                                          status:
                                            schedule.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
                                        })
                                      }
                                      className="h-7 w-7 p-0 text-muted-foreground"
                                    >
                                      {schedule.status === 'ACTIVE' ? (
                                        <Pause className="h-3.5 w-3.5" />
                                      ) : (
                                        <Play className="h-3.5 w-3.5" />
                                      )}
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      aria-label="Delete schedule"
                                      disabled={deleteMutation.isPending}
                                      onClick={() => setPendingDeleteSchedule(schedule)}
                                      className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </section>
            {/* Section 3: Dismissed Chronic Patterns */}
            {showDismissed && dismissedSchedules.length > 0 && (
              <section className="space-y-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Dismissed Chronic Fault Patterns ({dismissedSchedules.length})
                  </h2>
                  <p className="text-[12px] text-muted-foreground">
                    Patterns hidden from active detection. Restore one to re-enable alerts or promote it to an active PM schedule.
                  </p>
                </div>

                <Card className="overflow-hidden py-0">
                  <CardContent className="divide-y divide-border/60 p-0">
                    {dismissedSchedules.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[13px] font-semibold text-foreground">{item.title}</p>
                          <p className="text-[12px] text-muted-foreground">
                            {item.location} · {item.category}
                            {item.department?.name ? ` · ${item.department.name}` : ''}
                            {item.sourceIssueCount > 0 ? ` · ${item.sourceIssueCount} incident(s)` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={deleteMutation.isPending}
                            onClick={() =>
                              deleteMutation.mutate({ id: item.id, mode: 'restore-alert' })
                            }
                            className="h-8 gap-1.5 text-[12px]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restore Alert
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={updateScheduleMutation.isPending}
                            onClick={() =>
                              updateScheduleMutation.mutate({
                                id: item.id,
                                data: { status: 'ACTIVE' },
                              })
                            }
                            className="h-8 gap-1.5 text-[12px]"
                          >
                            <Play className="h-3.5 w-3.5" />
                            Activate PM Schedule
                          </Button>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </section>
            )}
          </>
        )}
      </PageContainer>

      <ScheduleCheckupDialog
        open={dialogOpen}
        alert={selectedAlert}
        editingSchedule={editingSchedule}
        staffMembers={staffMembers}
        departments={departments.filter((d) => d.isOperational !== false)}
        defaultDepartmentId={userProfile?.departmentId ?? null}
        isAdmin={isAdmin}
        isSubmitting={createMutation.isPending || updateScheduleMutation.isPending}
        errorMessage={dialogError}
        onClose={() => {
          setDialogOpen(false);
          setSelectedAlert(null);
          setEditingSchedule(null);
        }}
        onSubmit={(payload) => {
          if (editingSchedule) {
            return updateScheduleMutation.mutateAsync({
              id: editingSchedule.id,
              data: {
                title: payload.title,
                location: payload.location,
                category: payload.category,
                priority: payload.priority,
                departmentId: payload.departmentId ?? null,
                assignedStaffId: payload.assignedStaffId ?? null,
                intervalDays: payload.intervalDays,
                description: payload.description,
              },
            });
          }
          return createMutation.mutate(payload);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteSchedule)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteSchedule(null);
        }}
        title="Delete Preventive Schedule?"
        description={
          pendingDeleteSchedule
            ? `This removes "${pendingDeleteSchedule.title}" (${pendingDeleteSchedule.location}). Existing generated work orders are preserved.`
            : ''
        }
        confirmLabel="Delete Schedule"
        variant="destructive"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (pendingDeleteSchedule) {
            deleteMutation.mutate({ id: pendingDeleteSchedule.id, mode: 'delete' });
          }
        }}
      />
    </div>
  );
}
