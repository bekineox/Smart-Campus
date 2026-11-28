'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Repeat,
  X,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type {
  ChronicFaultAlert,
  CreateSchedulePayload,
  PreventiveOverviewResponse,
} from '../types';
import { ScheduleCheckupDialog } from './ScheduleCheckupDialog';

interface ChronicFaultAlertsCardProps {
  portal: 'department' | 'admin';
  enabled: boolean;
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
    className: 'border-[var(--color-status-verification-fg)]/20 bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-[#7FE0C7]',
  },
};

export function ChronicFaultAlertsCard({ portal, enabled }: ChronicFaultAlertsCardProps) {
  const queryClient = useQueryClient();
  const [selectedAlert, setSelectedAlert] = useState<ChronicFaultAlert | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isAdmin = portal === 'admin';
  const preventiveHref = isAdmin ? '/admin/preventive' : '/department/preventive';
  const issueHrefPrefix = isAdmin ? '/admin/issues' : '/department/issues';

  const { data } = useQuery<PreventiveOverviewResponse>({
    queryKey: ['preventive-overview', portal],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/preventive?windowDays=30');
      if (!response.ok) throw new Error('Failed to load chronic fault alerts');
      return response.json();
    },
    enabled,
  });

  const { data: staffMembers = [] } = useQuery<StaffWorkloadMember[]>({
    queryKey: ['department-staff-members'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/users/department-staff');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: enabled && !isAdmin,
  });

  const { data: departments = [] } = useQuery<Array<{ id: string; name: string; isOperational?: boolean }>>({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/users/departments');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: enabled && isAdmin,
  });

  const scheduleMutation = useMutation({
    mutationFn: async (payload: CreateSchedulePayload) => {
      setActionError(null);
      const res = await fetchWithAuth('/api/preventive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to schedule preventive checkup');
      }
      return res.json();
    },
    onSuccess: (result, variables) => {
      setSelectedAlert(null);
      queryClient.invalidateQueries({ queryKey: ['preventive-overview'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      if (variables.status === 'DISMISSED') {
        setFeedback('Dismissed recurring pattern alert.');
      } else if (result?.createdIssue) {
        setFeedback(`Scheduled preventive care & created "[PM]" inspection ticket.`);
      } else {
        setFeedback('Saved preventive maintenance schedule.');
      }
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const alerts = data?.alerts ?? [];
  if (!enabled || (alerts.length === 0 && !feedback)) {
    return null;
  }

  return (
    <>
      <Card className="border-amber-500/30 bg-amber-500/[0.03] py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/20 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
              <Repeat className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[14px] font-semibold text-foreground">
                  Chronic Fault Alerts
                </h2>
                {alerts.length > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                    {alerts.length} detected
                  </span>
                )}
              </div>
              <p className="text-[12px] text-muted-foreground">
                Repeated failures at the same location — convert into scheduled preventive checkups.
              </p>
            </div>
          </div>

          <Link href={preventiveHref}>
            <Button variant="outline" size="sm" className="h-8 gap-1.5 bg-card text-[12px]">
              Manage Preventive Care
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <CardContent className="divide-y divide-border/60 p-0">
          {feedback && (
            <div className="flex items-center justify-between gap-2 bg-[var(--surface-mint)]/65 px-5 py-2.5 text-[12.5px] font-medium text-[var(--color-status-open-fg)] dark:bg-emerald-500/15 dark:text-[#7FE0C7]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {feedback}
              </span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss message"
                className="rounded p-1 hover:bg-[var(--surface-mint-border)]/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {alerts.slice(0, 3).map((alert) => {
            const badge = SEVERITY_BADGE[alert.severity];
            return (
              <div
                key={alert.fingerprintKey}
                className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${badge.className}`}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {badge.label}
                    </span>
                    <span className="text-[13.5px] font-semibold text-foreground">
                      {alert.title}
                    </span>
                    <span className="rounded-md bg-[var(--surface-mint)]/70 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--color-status-open-fg)] dark:bg-primary/15 dark:text-[#7FE0C7]">
                      {alert.occurrences} reports / {alert.windowDays}d
                    </span>
                    {alert.resolvedCount > 0 && (
                      <span className="text-[11.5px] text-muted-foreground">
                        · Recurred after {alert.resolvedCount} fix{alert.resolvedCount > 1 ? 'es' : ''}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
                    {alert.departmentName && <span>{alert.departmentName}</span>}
                    <span>· Recent:</span>
                    {alert.sampleIssues.slice(0, 2).map((item) => (
                      <Link
                        key={item.id}
                        href={`${issueHrefPrefix}/${item.id}`}
                        className="max-w-[200px] truncate underline decoration-border hover:text-primary"
                      >
                        {item.title}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={scheduleMutation.isPending}
                    onClick={() =>
                      scheduleMutation.mutate({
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
                      setActionError(null);
                      setSelectedAlert(alert);
                    }}
                    className="h-8 gap-1.5 text-[12px]"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Schedule Checkup
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <ScheduleCheckupDialog
        open={Boolean(selectedAlert)}
        alert={selectedAlert}
        staffMembers={staffMembers}
        departments={departments.filter((d) => d.isOperational !== false)}
        isAdmin={isAdmin}
        isSubmitting={scheduleMutation.isPending}
        errorMessage={actionError}
        onClose={() => setSelectedAlert(null)}
        onSubmit={(payload) => scheduleMutation.mutate(payload)}
      />
    </>
  );
}
