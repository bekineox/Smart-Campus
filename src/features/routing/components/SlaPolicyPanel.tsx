'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Loader2,
  Save,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { useToast } from '@/components/providers/toast-provider';
import type { SlaPolicyConfig } from '@/features/routing/services/sla-policy.service';

export function SlaPolicyPanel() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [criticalHours, setCriticalHours] = useState(4);
  const [highHours, setHighHours] = useState(24);
  const [mediumHours, setMediumHours] = useState(72);
  const [lowHours, setLowHours] = useState(168);
  const [verificationReminderHours, setVerificationReminderHours] = useState(48);
  const [autoCloseVerificationHours, setAutoCloseVerificationHours] = useState(120);
  const [autoBumpPriorityOnSweep, setAutoBumpPriorityOnSweep] = useState(true);

  const { data: policy, isLoading } = useQuery<SlaPolicyConfig>({
    queryKey: ['admin-sla-policy'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/admin/sla-policy');
      if (!res.ok) throw new Error('Failed to load SLA policy');
      return res.json();
    },
  });

  useEffect(() => {
    if (!policy) return;
    setCriticalHours(policy.criticalHours);
    setHighHours(policy.highHours);
    setMediumHours(policy.mediumHours);
    setLowHours(policy.lowHours);
    setVerificationReminderHours(policy.verificationReminderHours);
    setAutoCloseVerificationHours(policy.autoCloseVerificationHours);
    setAutoBumpPriorityOnSweep(policy.autoBumpPriorityOnSweep);
  }, [policy]);

  const savePolicyMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/admin/sla-policy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          criticalHours,
          highHours,
          mediumHours,
          lowHours,
          verificationReminderHours,
          autoCloseVerificationHours,
          autoBumpPriorityOnSweep,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to save SLA policy');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-sla-policy'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      toast.success('Campus SLA targets and watchdog rules saved.');
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to save SLA policy'),
  });

  const sweepMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/admin/sla-policy/sweep', {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'SLA sweep failed');
      }
      return res.json();
    },
    onSuccess: (summary) => {
      queryClient.invalidateQueries({ queryKey: ['admin-sla-policy'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      toast.success(
        `SLA Sweep complete: ${summary.escalatedCount} escalated, ${summary.verificationRemindedCount} verification reminders sent, ${summary.verificationAutoClosedCount} auto-closed.`
      );
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to run SLA sweep'),
  });

  if (isLoading) {
    return <TableSkeleton rows={5} columns={4} />;
  }

  const slaValidationError = (() => {
    if (criticalHours > highHours) {
      return 'SLA targets must follow Critical <= High <= Medium <= Low (Critical exceeds High).';
    }
    if (highHours > mediumHours) {
      return 'SLA targets must follow Critical <= High <= Medium <= Low (High exceeds Medium).';
    }
    if (mediumHours > lowHours) {
      return 'SLA targets must follow Critical <= High <= Medium <= Low (Medium exceeds Low).';
    }
    if (
      verificationReminderHours > 0 &&
      autoCloseVerificationHours > 0 &&
      verificationReminderHours >= autoCloseVerificationHours
    ) {
      return 'Verification reminder window must be strictly shorter than the auto-close verification window.';
    }
    return null;
  })();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <CardTitle className="text-base font-semibold">
                Configurable SLA Target Hours
              </CardTitle>
            </div>
            <CardDescription className="mt-1">
              Customize campus response commitments per priority level and automate stale-verification follow-ups.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={sweepMutation.isPending}
              onClick={() => sweepMutation.mutate()}
              className="h-9 gap-1.5"
            >
              {sweepMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5 text-amber-600" />
              )}
              Run SLA Sweep
            </Button>
            <Button
              type="button"
              disabled={savePolicyMutation.isPending || Boolean(slaValidationError)}
              onClick={() => savePolicyMutation.mutate()}
              className="h-9 gap-1.5"
            >
              {savePolicyMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save SLA Policy
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {slaValidationError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{slaValidationError}</span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5 rounded-xl border border-rose-500/20 bg-rose-500/[0.03] p-3.5">
              <Label htmlFor="sla-critical" className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                Critical Target (hours)
              </Label>
              <Input
                id="sla-critical"
                type="number"
                min={1}
                max={168}
                value={criticalHours}
                onChange={(e) => setCriticalHours(Number(e.target.value) || 1)}
              />
              <p className="text-[11px] text-muted-foreground">Default: 4h</p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-amber-500/20 bg-amber-500/[0.03] p-3.5">
              <Label htmlFor="sla-high" className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                High Target (hours)
              </Label>
              <Input
                id="sla-high"
                type="number"
                min={1}
                max={336}
                value={highHours}
                onChange={(e) => setHighHours(Number(e.target.value) || 1)}
              />
              <p className="text-[11px] text-muted-foreground">Default: 24h (1 day)</p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-border bg-secondary/20 p-3.5">
              <Label htmlFor="sla-medium" className="text-xs font-semibold text-foreground">
                Medium Target (hours)
              </Label>
              <Input
                id="sla-medium"
                type="number"
                min={1}
                max={720}
                value={mediumHours}
                onChange={(e) => setMediumHours(Number(e.target.value) || 1)}
              />
              <p className="text-[11px] text-muted-foreground">Default: 72h (3 days)</p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/55 p-3.5">
              <Label htmlFor="sla-low" className="text-xs font-semibold text-foreground">
                Low Target (hours)
              </Label>
              <Input
                id="sla-low"
                type="number"
                min={1}
                max={1440}
                value={lowHours}
                onChange={(e) => setLowHours(Number(e.target.value) || 1)}
              />
              <p className="text-[11px] text-muted-foreground">Default: 168h (7 days)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5 rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-primary" />
                <Label htmlFor="sla-verify-remind" className="text-xs font-semibold">
                  Verification Reminder Window (hours)
                </Label>
              </div>
              <Input
                id="sla-verify-remind"
                type="number"
                min={0}
                max={720}
                value={verificationReminderHours}
                onChange={(e) => setVerificationReminderHours(Math.max(0, Number(e.target.value) || 0))}
              />
              <p className="text-[11px] text-muted-foreground">
                Ping students when fixed issues sit in VERIFICATION longer than this (0 disables reminders).
              </p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-border p-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <Label htmlFor="sla-verify-autoclose" className="text-xs font-semibold">
                  Auto-Close Verification Window (hours)
                </Label>
              </div>
              <Input
                id="sla-verify-autoclose"
                type="number"
                min={0}
                max={1440}
                value={autoCloseVerificationHours}
                onChange={(e) => setAutoCloseVerificationHours(Math.max(0, Number(e.target.value) || 0))}
              />
              <p className="text-[11px] text-muted-foreground">
                Auto-resolve VERIFICATION tickets after this window if the reporter does not dispute (0 disables auto-close).
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-secondary/15 p-3.5">
            <input
              type="checkbox"
              checked={autoBumpPriorityOnSweep}
              onChange={(e) => setAutoBumpPriorityOnSweep(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
            />
            <div className="space-y-0.5">
              <span className="text-sm font-medium text-foreground">
                Auto-escalate ticket priority during SLA Sweep
              </span>
              <p className="text-xs text-muted-foreground">
                Automatically bumps overdue ticket priority (LOW → MEDIUM → HIGH → CRITICAL) alongside alerting department managers (with a 12h repeat cooldown).
              </p>
            </div>
          </label>

          {/* Last Watchdog Run Status */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--surface-mint-border)]/40 bg-[var(--surface-mint)]/40 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>
                Last Watchdog Sweep:{' '}
                <strong className="text-foreground">
                  {policy?.lastSweepAt ? formatRelativeTime(policy.lastSweepAt) : 'Never run'}
                </strong>
              </span>
            </div>

            {policy?.lastSweepSummary && (
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="gap-1 border-rose-500/30 text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="h-3 w-3" />
                  {policy.lastSweepSummary.escalatedCount ?? 0} escalated
                </Badge>
                <Badge variant="outline">
                  {policy.lastSweepSummary.verificationRemindedCount ?? 0} reminded
                </Badge>
                <Badge variant="outline" className="border-[var(--color-status-resolved-fg)]/20 bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]">
                  {policy.lastSweepSummary.verificationAutoClosedCount ?? 0} auto-closed
                </Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
