'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Pencil,
  Star,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { fetchAllIssues } from '@/features/issues/utils/fetch-issues';
import type { StaffAvailability } from '@/shared';
import {
  getAvailabilityLabel,
  type LoadLevel,
  type StaffWorkloadMember,
} from '@/features/departments/utils/staff-workload';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { OverviewMetricCard } from '@/features/dashboard/components/OverviewMetricCard';
import type { DashboardMetric } from '@/features/dashboard/components/types';
import type { QueueIssueItem } from '@/features/issues/components/department-queue-view';

interface ScoreboardMember {
  id: string;
  name: string | null;
  resolvedCount: number;
  averageRating: number | null;
  ratingsCount: number;
}

const LOAD_PILL_STYLE: Record<LoadLevel, string> = {
  available: 'border-[var(--color-status-resolved-fg)]/20 bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]',
  moderate: 'border-[var(--color-status-progress-fg)]/20 bg-[var(--color-status-progress)] text-[var(--color-status-progress-fg)]',
  heavy: 'border-[var(--color-status-critical-fg)]/20 bg-[var(--color-status-critical)] text-[var(--color-status-critical-fg)]',
};

const LOAD_PILL_LABEL: Record<LoadLevel, string> = {
  available: 'Light load',
  moderate: 'Moderate load',
  heavy: 'Heavy load',
};

export function DepartmentTeamWorkspace() {
  const queryClient = useQueryClient();
  const [editingSpecialtyId, setEditingSpecialtyId] = useState<string | null>(null);
  const [specialtyDraft, setSpecialtyDraft] = useState('');
  const [teamActionError, setTeamActionError] = useState<string | null>(null);
  const { data: userProfile, isLoading: profileLoading } = useQuery<{
    id: string;
    isManager?: boolean;
    department?: { name?: string } | null;
  }>({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile');
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
  });

  const isManager = Boolean(userProfile?.isManager);

  const { data: staffMembers = [], isLoading: staffLoading } = useQuery<StaffWorkloadMember[]>({
    queryKey: ['department-staff-members'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/users/department-staff');
      if (!response.ok) throw new Error('Failed to load team roster');
      return response.json();
    },
    enabled: isManager,
  });

  const updateStaffMutation = useMutation({
    mutationFn: async ({
      id,
      availability,
      specialty,
    }: {
      id: string;
      availability?: StaffAvailability;
      specialty?: string | null;
    }) => {
      setTeamActionError(null);
      const response = await fetchWithAuth(`/api/users/department-staff/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(availability !== undefined ? { availability } : {}),
          ...(specialty !== undefined ? { specialty } : {}),
        }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update technician');
      }
      return response.json();
    },
    onSuccess: () => {
      setEditingSpecialtyId(null);
      queryClient.invalidateQueries({ queryKey: ['department-staff-members'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
    },
    onError: (err: Error) => setTeamActionError(err.message),
  });

  const { data: issues = [], isLoading: issuesLoading } = useQuery<QueueIssueItem[]>({
    queryKey: ['department-all-issues', 'active-team'],
    queryFn: () => fetchAllIssues<QueueIssueItem>({ status: 'ACTIVE', limit: 100 }),
    enabled: isManager,
  });

  const { data: dashboardData } = useQuery<{
    analytics?: {
      scoreboard?: ScoreboardMember[];
      averageRating?: number | null;
      ratingsCount?: number;
    };
  }>({
    queryKey: ['department-dashboard'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/dashboard/department');
      if (!response.ok) throw new Error('Failed to fetch analytics');
      return response.json();
    },
    enabled: isManager,
  });

  const activeIssues = useMemo(
    () => issues.filter((i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED'),
    [issues]
  );

  const unassignedCount = useMemo(
    () => activeIssues.filter((i) => !(i.assignedStaffId || i.assignedStaff?.id)).length,
    [activeIssues]
  );

  const teamRows = useMemo(() => {
    const scoreboardMap = new Map<string, ScoreboardMember>();
    for (const member of dashboardData?.analytics?.scoreboard ?? []) {
      scoreboardMap.set(member.id, member);
    }

    return staffMembers.map((member) => {
      const memberActive = activeIssues.filter(
        (i) =>
          (i.assignedStaffId || i.assignedStaff?.id) === member.id ||
          i.helpers?.some((h) => h.userId === member.id)
      );
      const inProgressCount = memberActive.filter((i) => i.status === 'IN_PROGRESS').length;

      const score = scoreboardMap.get(member.id);
      return {
        ...member,
        inProgressCount,
        resolvedCount: score?.resolvedCount ?? 0,
        averageRating: score?.averageRating ?? null,
        ratingsCount: score?.ratingsCount ?? 0,
      };
    });
  }, [staffMembers, activeIssues, dashboardData]);

  const isLoading = profileLoading || (isManager && (staffLoading || issuesLoading));

  const ratingsCount = dashboardData?.analytics?.ratingsCount ?? 0;
  const avgRating = dashboardData?.analytics?.averageRating;

  const metrics: DashboardMetric[] = [
    {
      label: 'Department Technicians',
      value: staffMembers.length,
      icon: Users,
      color: 'text-primary dark:text-sky-300',
      bg: 'bg-muted/40',
      subtitle: userProfile?.department?.name
        ? `${userProfile.department.name} roster`
        : 'Active department staff',
    },
    {
      label: 'Active Department Queue',
      value: activeIssues.length,
      icon: ClipboardList,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-500/10',
      subtitle: 'Open, assigned, or in verification',
      href: '/department/issues',
    },
    {
      label: 'Unassigned Tickets',
      value: unassignedCount,
      icon: UserMinus,
      color: unassignedCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--color-status-resolved-fg)]',
      bg: unassignedCount > 0 ? 'bg-rose-500/10' : 'bg-[var(--color-status-resolved)]',
      subtitle: unassignedCount > 0 ? 'Need technician dispatch' : 'All tickets assigned',
      href: '/department/issues?tab=unassigned',
    },
    {
      label: 'Team Student Rating',
      value: ratingsCount > 0 && avgRating != null ? `${Number(avgRating).toFixed(1)}/5` : '—',
      icon: Star,
      color: 'text-primary dark:text-sky-300',
      bg: 'bg-muted/40',
      subtitle: ratingsCount > 0 ? `From ${ratingsCount} verified fixes` : 'No student ratings yet',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar title="Team & Workload" subtitle="Monitor technician capacity and dispatch work" />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>Team &amp; Workload</PageHeaderHeading>
            <PageHeaderDescription>
              Balance active issue loads across technicians and dispatch unassigned campus tickets.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <ButtonLink
              href="/department/issues?tab=unassigned"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
            >
              Dispatch Unassigned ({unassignedCount})
              <ArrowRight className="h-3.5 w-3.5" />
            </ButtonLink>
          </PageHeaderActions>
        </PageHeader>

        {!profileLoading && !isManager ? (
          <EmptyState
            icon={AlertCircle}
            title="Manager access required"
            description="Team workload management is available to department managers. View your personal tasks in the Work Queue."
            action={
              <ButtonLink href="/department/issues" size="sm">Go to Work Queue</ButtonLink>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map((metric, index) => (
                <OverviewMetricCard
                  key={metric.label}
                  metric={metric}
                  variant={index === 0 ? 'mint' : 'default'}
                  isLoading={isLoading}
                />
              ))}
            </div>

            {teamActionError && (
              <div
                role="alert"
                className="flex items-center justify-between rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-2.5 text-[13px] font-medium text-destructive"
              >
                <span>{teamActionError}</span>
                <button
                  type="button"
                  onClick={() => setTeamActionError(null)}
                  className="rounded p-1 hover:bg-destructive/15"
                  aria-label="Dismiss error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {isLoading ? (
              <TableSkeleton rows={4} columns={7} />
            ) : teamRows.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No technicians assigned to this department"
                description="Ask a campus administrator to assign staff accounts to your department."
                action={
                  <ButtonLink href="/department/issues" size="sm">
                    Go to Work Queue
                  </ButtonLink>
                }
              />
            ) : (
              <Card className="py-0 overflow-hidden">
                <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                  <div>
                    <h2 className="text-[14px] font-semibold text-foreground">
                      Technician Workload &amp; Availability
                    </h2>
                    <p className="text-[12px] text-muted-foreground">
                      Live Lead + Assisting Crew workload, shift status, and trade specialty tags.
                    </p>
                  </div>
                </div>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                          <th className="py-2.5 pl-5 pr-3">Technician &amp; Specialty</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Availability</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Active Load</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">In Progress</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Overdue</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Resolved</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Rating</th>
                          <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Queue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60 text-[13px]">
                        {teamRows.map((member) => {
                          const isEditingSpecialty = editingSpecialtyId === member.id;
                          return (
                            <tr key={member.id} className="hover:bg-[var(--surface-hover)] transition-colors">
                              <td className="py-3.5 pl-5 pr-3">
                                <div className="flex items-start gap-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-semibold text-accent-foreground">
                                    {(member.name || member.email).charAt(0).toUpperCase()}
                                  </div>
                                  <div className="min-w-0 space-y-1">
                                    <div>
                                      <p className="font-medium text-foreground truncate">
                                        {member.name || member.email}
                                      </p>
                                      <p className="text-[12px] text-muted-foreground truncate">
                                        {member.email}
                                      </p>
                                    </div>
                                    {isEditingSpecialty ? (
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="text"
                                          value={specialtyDraft}
                                          maxLength={60}
                                          placeholder="e.g. High Voltage"
                                          onChange={(e) => setSpecialtyDraft(e.target.value)}
                                          className="h-7 w-40 rounded border border-input bg-background px-2 text-[12px] text-foreground outline-none focus:border-primary"
                                        />
                                        <button
                                          type="button"
                                          disabled={updateStaffMutation.isPending}
                                          onClick={() =>
                                            updateStaffMutation.mutate({
                                              id: member.id,
                                              specialty: specialtyDraft.trim() || null,
                                            })
                                          }
                                          aria-label="Save specialty"
                                          className="inline-flex h-7 w-7 items-center justify-center rounded bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                                        >
                                          {updateStaffMutation.isPending ? (
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                          ) : (
                                            <Check className="h-3 w-3" />
                                          )}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingSpecialtyId(null)}
                                          aria-label="Cancel editing specialty"
                                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingSpecialtyId(member.id);
                                          setSpecialtyDraft(member.specialty ?? '');
                                        }}
                                        className="inline-flex items-center gap-1 rounded border border-border/80 bg-secondary/40 px-1.5 py-0.5 text-[12px] text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent/50 hover:text-foreground"
                                      >
                                        <Pencil className="h-2.5 w-2.5" />
                                        <span>{member.specialty || 'Add specialty'}</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3.5 whitespace-nowrap">
                                <select
                                  aria-label={`Availability for ${member.name || member.email}`}
                                  value={member.availability}
                                  disabled={updateStaffMutation.isPending}
                                  onChange={(e) =>
                                    updateStaffMutation.mutate({
                                      id: member.id,
                                      availability: e.target.value as StaffAvailability,
                                    })
                                  }
                                  className="h-8 rounded-lg border border-input bg-card px-2 text-[12px] font-medium text-foreground outline-none focus:border-primary"
                                >
                                  <option value="AVAILABLE">{getAvailabilityLabel('AVAILABLE')}</option>
                                  <option value="ON_SITE">{getAvailabilityLabel('ON_SITE')}</option>
                                  <option value="OFF_DUTY">{getAvailabilityLabel('OFF_DUTY')}</option>
                                </select>
                              </td>
                              <td className="px-3 py-3.5 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold tabular-nums text-foreground">
                                    {member.activeCount}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[12px] font-semibold ${LOAD_PILL_STYLE[member.loadLevel]}`}
                                  >
                                    {LOAD_PILL_LABEL[member.loadLevel]}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-3.5 tabular-nums text-muted-foreground">
                                {member.inProgressCount}
                              </td>
                              <td className="px-3 py-3.5 tabular-nums">
                                {member.overdueCount > 0 ? (
                                  <span className="inline-flex items-center rounded-md border border-[var(--color-status-critical-fg)]/20 bg-[var(--color-status-critical)] px-2 py-0.5 text-[12px] font-semibold text-[var(--color-status-critical-fg)]">
                                    {member.overdueCount} overdue
                                  </span>
                                ) : (
                                  <span className="text-[12px] text-muted-foreground">0</span>
                                )}
                              </td>
                              <td className="px-3 py-3.5 tabular-nums">
                                <span className="inline-flex items-center gap-1 font-medium text-primary dark:text-sky-300">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {member.resolvedCount}
                                </span>
                              </td>
                              <td className="px-3 py-3.5 tabular-nums text-[13px] text-muted-foreground">
                                {member.averageRating != null ? `${member.averageRating}/5` : '—'}
                              </td>
                              <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                                <Link
                                  href={`/department/issues?staffId=${member.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/50 hover:text-accent-foreground"
                                >
                                  View tasks
                                  <ArrowRight className="h-3 w-3" />
                                </Link>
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
          </>
        )}
      </PageContainer>
    </div>
  );
}
