'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  Route,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { cn, formatRelativeTime } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';
import type { IssueBlockerInfo, StaffAvailability } from '@/shared';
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
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { ErrorState } from '@/components/ui/feedback/error-state';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import {
  getAvailabilityLabel,
  type LoadLevel,
} from '@/features/departments/utils/staff-workload';
import { useToast } from '@/components/providers/toast-provider';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';

type QueueTab = 'active' | 'unassigned' | 'at-risk' | 'resolved' | 'all';

interface DepartmentWorkloadIssue {
  id: string;
  title: string;
  category: string;
  status: string;
  priority: string;
  location: string;
  assignedStaffId: string | null;
  assignedStaff?: { id: string; name: string; availability?: string } | null;
  author?: { id: string; name: string } | null;
  affectedStudentsCount: number;
  rating: number | null;
  createdAt: string;
  updatedAt: string;
  sla: {
    state: 'resolved' | 'verification' | 'overdue' | 'due-soon' | 'on-track' | 'rejected';
    statusText: string;
    detailText: string;
    dueLabel: string;
    targetLabel: string;
    progressPercent: number;
  };
  blocker?: IssueBlockerInfo | null;
}

interface StaffWorkloadItem {
  id: string;
  name: string;
  email: string;
  isManager: boolean;
  isActive: boolean;
  availability: StaffAvailability;
  specialty?: string | null;
  activeCount: number;
  overdueCount: number;
  resolvedCount: number;
  loadLevel: LoadLevel;
}

export interface DepartmentWorkloadDetailResponse {
  department: {
    id: string;
    name: string;
    isOperational: boolean;
  };
  summary: {
    totalIssues: number;
    openIssues: number;
    resolvedIssues: number;
    unassignedIssues: number;
    overdueCount: number;
    dueSoonCount: number;
    slaComplianceRate: number;
    avgResolutionHours: number;
    staffCount: number;
    activeStaffCount: number;
  };
  staffWorkload: StaffWorkloadItem[];
  routingRules: Array<{ category: string; autoAssign: boolean }>;
  issues: DepartmentWorkloadIssue[];
}

const LOAD_PILL_STYLE: Record<LoadLevel, string> = {
  available:
    'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  moderate:
    'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  heavy: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
};

export default function AdminDepartmentWorkloadPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { getCategoryLabel } = useIssueCategories();
  const departmentId = typeof params.id === 'string' ? params.id : '';
  const [activeTab, setActiveTab] = useState<QueueTab>('active');
  const [assigningIssueId, setAssigningIssueId] = useState<string | null>(null);
  const [updatingStaffId, setUpdatingStaffId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<DepartmentWorkloadDetailResponse>({
    queryKey: ['admin-department-workload', departmentId],
    queryFn: async () => {
      const res = await fetchWithAuth(`/api/users/departments/${departmentId}`, {
        credentials: 'include',
      });
      if (!res.ok) {
        if (res.status === 401) {
          router.push('/login');
        }
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to load department workload');
      }
      return res.json();
    },
    enabled: Boolean(departmentId),
  });

  const assignStaffMutation = useMutation({
    mutationFn: async ({
      issueId,
      assignedStaffId,
    }: {
      issueId: string;
      assignedStaffId: string | null;
    }) => {
      setAssigningIssueId(issueId);
      const res = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ assignedStaffId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to assign staff');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-department-workload', departmentId] });
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      toast.success('Technician assignment updated.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Could not update assignment');
    },
    onSettled: () => setAssigningIssueId(null),
  });

  const updateStaffAvailabilityMutation = useMutation({
    mutationFn: async ({
      staffId,
      availability,
    }: {
      staffId: string;
      availability: StaffAvailability;
    }) => {
      setUpdatingStaffId(staffId);
      const res = await fetchWithAuth(`/api/users/department-staff/${staffId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ availability }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update staff availability');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-department-workload', departmentId] });
      queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      toast.success('Technician shift availability updated.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Could not update availability');
    },
    onSettled: () => setUpdatingStaffId(null),
  });

  const filteredIssues = useMemo(() => {
    const issues = data?.issues ?? [];
    switch (activeTab) {
      case 'active':
        return issues.filter((i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED');
      case 'unassigned':
        return issues.filter(
          (i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED' && !i.assignedStaffId
        );
      case 'at-risk':
        return issues.filter(
          (i) => i.sla.state === 'overdue' || i.sla.state === 'due-soon'
        );
      case 'resolved':
        return issues.filter((i) => i.status === 'RESOLVED');
      default:
        return issues;
    }
  }, [data?.issues, activeTab]);

  const dept = data?.department;
  const summary = data?.summary;
  const staffWorkload = data?.staffWorkload ?? [];
  const routingRules = data?.routingRules ?? [];

  const tabs: Array<{ key: QueueTab; label: string; count: number }> = [
    { key: 'active', label: 'Active Queue', count: summary?.openIssues ?? 0 },
    { key: 'unassigned', label: 'Unassigned', count: summary?.unassignedIssues ?? 0 },
    {
      key: 'at-risk',
      label: 'Overdue / Due Soon',
      count: (summary?.overdueCount ?? 0) + (summary?.dueSoonCount ?? 0),
    },
    { key: 'resolved', label: 'Resolved', count: summary?.resolvedIssues ?? 0 },
    { key: 'all', label: 'All Tickets', count: summary?.totalIssues ?? 0 },
  ];

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar
        title={dept ? `${dept.name} Workload` : 'Department Workload'}
        subtitle="Operational queue, SLA health, and technician capacity"
      />
      <PageContainer className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/admin/departments"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Registered Departments
          </Link>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} columns={4} />
        ) : isError || !data || !dept || !summary ? (
          <ErrorState
            title="Could not load department workload"
            description="The department may not exist or you may need to refresh your session."
            action={
              <Button variant="outline" size="sm" onClick={() => void refetch()}>
                Try Again
              </Button>
            }
          />
        ) : (
          <>
            <PageHeader variant="banner">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
                    Department Operations
                  </p>
                  <span
                    className={cn(
                      'rounded-full border px-2 py-0.5 text-[12px] font-semibold',
                      dept.isOperational
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-border bg-secondary text-muted-foreground'
                    )}
                  >
                    {dept.isOperational ? 'Operational' : 'Inactive'}
                  </span>
                </div>
                <PageHeaderHeading className="mt-1">{dept.name}</PageHeaderHeading>
                <PageHeaderDescription>
                  Monitor technician capacity, triage unassigned tickets, and protect SLA compliance for {dept.name}.
                </PageHeaderDescription>
              </div>
              <PageHeaderActions className="flex-wrap">
                <ButtonLink
                  href="/admin/assignments"
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5"
                >
                  <Route className="h-3.5 w-3.5" />
                  Routing Rules
                </ButtonLink>
                <ButtonLink href="/admin/users" size="sm" className="h-9 gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Manage Staff ({summary.staffCount})
                </ButtonLink>
              </PageHeaderActions>
            </PageHeader>

            {/* Summary KPI Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="py-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
                    <span>Active Workload</span>
                    <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                    {summary.openIssues}
                  </p>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    {summary.unassignedIssues} awaiting technician assignment
                  </p>
                </CardContent>
              </Card>

              <Card className="py-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
                    <span>SLA Compliance</span>
                    <ShieldAlert
                      className={cn(
                        'h-4 w-4',
                        summary.overdueCount > 0 ? 'text-destructive' : 'text-primary'
                      )}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                    {summary.slaComplianceRate}%
                  </p>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    {summary.overdueCount} overdue · {summary.dueSoonCount} due soon
                  </p>
                </CardContent>
              </Card>

              <Card className="py-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
                    <span>Team On Shift</span>
                    <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                    {summary.activeStaffCount}/{summary.staffCount}
                  </p>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    Active operational staff assigned here
                  </p>
                </CardContent>
              </Card>

              <Card className="py-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
                    <span>Resolved Tickets</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  </div>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                    {summary.resolvedIssues}
                  </p>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    Avg turnaround: {summary.avgResolutionHours}h ({summary.totalIssues} total)
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Left 2/3 — Ticket Queue */}
              <div className="space-y-4 lg:col-span-2">
                <Card className="overflow-hidden py-0">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                    <div>
                      <h2 className="text-[15px] font-semibold text-foreground">
                        Department Issue Queue
                      </h2>
                      <p className="text-[12px] text-muted-foreground">
                        Inspect ticket SLAs or assign an available technician directly.
                      </p>
                    </div>
                  </div>

                  {/* Queue Filter Tabs */}
                  <div
                    className="flex flex-wrap gap-1.5 border-b border-border bg-secondary/20 px-5 py-3"
                    role="tablist"
                    aria-label="Filter department workload queue"
                  >
                    {tabs.map((tab) => {
                      const active = activeTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveTab(tab.key)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer',
                            active
                              ? 'bg-primary text-primary-foreground shadow-2xs'
                              : 'border border-border bg-card text-muted-foreground hover:text-foreground'
                          )}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={cn(
                              'rounded-full px-1.5 text-[12px] font-semibold tabular-nums',
                              active
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-secondary text-foreground'
                            )}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <CardContent className="p-0">
                    {filteredIssues.length === 0 ? (
                      <div className="p-6">
                        <EmptyState
                          icon={CheckCircle2}
                          title="No issues in this view"
                          description={`No ${dept.name} tickets match this filter right now.`}
                          action={
                            activeTab !== 'all' ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setActiveTab('all')}
                              >
                                View All Tickets
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => void refetch()}
                              >
                                Refresh Department
                              </Button>
                            )
                          }
                        />
                      </div>
                    ) : (
                      <div className="divide-y divide-border/60">
                        {filteredIssues.map((issue) => {
                          const isClosed =
                            issue.status === 'RESOLVED' || issue.status === 'REJECTED';
                          const isAssigning =
                            assigningIssueId === issue.id && assignStaffMutation.isPending;

                          return (
                            <div
                              key={issue.id}
                              className="flex flex-col gap-3 p-4 transition-colors hover:bg-[var(--surface-hover)] sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex min-w-0 items-start gap-3">
                                <CategoryIconBadge category={issue.category} size="sm" />
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[12px] font-semibold text-muted-foreground">
                                      {formatIssueTicketId(issue.id, issue.category)}
                                    </span>
                                    <StatusBadge status={issue.status} />
                                    <PriorityBadge priority={issue.priority} />
                                    {issue.blocker && (
                                      <WorkBlockerBadge blocker={issue.blocker} compact />
                                    )}
                                  </div>

                                  <Link
                                    href={`/admin/issues/${issue.id}`}
                                    className="group inline-flex items-center gap-1 text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline"
                                  >
                                    <span className="truncate">{issue.title}</span>
                                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                                  </Link>

                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-muted-foreground">
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="h-3 w-3" aria-hidden="true" />
                                      {issue.location}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <Clock3 className="h-3 w-3" aria-hidden="true" />
                                      <span
                                        className={cn(
                                          issue.sla.state === 'overdue' && 'font-semibold text-destructive',
                                          issue.sla.state === 'due-soon' && 'font-semibold text-amber-700 dark:text-amber-300'
                                        )}
                                      >
                                        {issue.sla.statusText}
                                      </span>
                                      {!isClosed ? ` (Due ${issue.sla.dueLabel})` : ''}
                                    </span>
                                    <span>Reported {formatRelativeTime(issue.createdAt)}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Direct Technician Assignment */}
                              <div className="flex shrink-0 items-center gap-2">
                                {!isClosed && staffWorkload.length > 0 ? (
                                  <div className="flex items-center gap-1.5">
                                    {isAssigning && (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                                    )}
                                    <select
                                      aria-label={`Assign technician for ${issue.title}`}
                                      value={issue.assignedStaffId ?? ''}
                                      disabled={isAssigning}
                                      onChange={(e) =>
                                        assignStaffMutation.mutate({
                                          issueId: issue.id,
                                          assignedStaffId: e.target.value || null,
                                        })
                                      }
                                      className="h-8 rounded-lg border border-input bg-card px-2.5 text-[12px] font-medium text-foreground outline-none focus:border-primary"
                                    >
                                      <option value="">Unassigned</option>
                                      {staffWorkload
                                        .filter((s) => s.isActive)
                                        .map((member) => (
                                          <option key={member.id} value={member.id}>
                                            {member.name} ({member.activeCount} active)
                                          </option>
                                        ))}
                                    </select>
                                  </div>
                                ) : (
                                  <span className="text-[12px] font-medium text-muted-foreground">
                                    {issue.assignedStaff?.name ?? 'Unassigned'}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right 1/3 — Staff Capacity & Auto-Routing */}
              <div className="space-y-6">
                <Card className="overflow-hidden py-0">
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                      <h2 className="text-[15px] font-semibold text-foreground">
                        Team Workload Breakdown
                      </h2>
                      <p className="text-[12px] text-muted-foreground">
                        Current active tickets &amp; availability per member
                      </p>
                    </div>
                    <Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  </div>
                  <CardContent className="p-0">
                    {staffWorkload.length === 0 ? (
                      <div className="p-5 text-center text-[13px] text-muted-foreground">
                        No operational staff are assigned to {dept.name} yet.{' '}
                        <Link href="/admin/users" className="font-semibold text-primary hover:underline">
                          Assign technicians →
                        </Link>
                      </div>
                    ) : (
                      <ul className="divide-y divide-border/60">
                        {staffWorkload.map((member) => (
                          <li key={member.id} className="space-y-1.5 px-5 py-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="truncate text-[13px] font-semibold text-foreground">
                                    {member.name}
                                  </p>
                                  {member.isManager && (
                                    <span className="rounded bg-primary/10 px-1.5 py-0.2 text-[12px] font-semibold text-primary">
                                      Manager
                                    </span>
                                  )}
                                  {!member.isActive && (
                                    <span className="rounded bg-rose-500/10 px-1.5 py-0.2 text-[12px] font-semibold text-rose-700">
                                      Suspended
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-[12px] text-muted-foreground">
                                  {getAvailabilityLabel(member.availability)}
                                  {member.specialty ? ` · ${member.specialty}` : ''}
                                </p>
                              </div>
                              <span
                                className={cn(
                                  'shrink-0 rounded-full border px-2 py-0.5 text-[12px] font-semibold tabular-nums',
                                  LOAD_PILL_STYLE[member.loadLevel]
                                )}
                              >
                                {member.activeCount} active
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
                              <span>{member.resolvedCount} resolved</span>
                              <div className="flex items-center gap-2">
                                {member.overdueCount > 0 && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-destructive">
                                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                    {member.overdueCount} overdue
                                  </span>
                                )}
                                {member.isActive && (
                                  <select
                                    aria-label={`Shift availability for ${member.name}`}
                                    value={member.availability}
                                    disabled={
                                      updatingStaffId === member.id &&
                                      updateStaffAvailabilityMutation.isPending
                                    }
                                    onChange={(e) =>
                                      updateStaffAvailabilityMutation.mutate({
                                        staffId: member.id,
                                        availability: e.target.value as StaffAvailability,
                                      })
                                    }
                                    className="h-6 rounded border border-input bg-card px-1.5 text-[12px] font-medium text-foreground outline-none focus:border-primary"
                                  >
                                    <option value="AVAILABLE">Available</option>
                                    <option value="ON_SITE">On Site</option>
                                    <option value="OFF_DUTY">Off Shift</option>
                                  </select>
                                )}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                <Card className="overflow-hidden py-0">
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                      <h2 className="text-[15px] font-semibold text-foreground">
                        Auto-Routed Categories
                      </h2>
                      <p className="text-[12px] text-muted-foreground">
                        Student categories routed to {dept.name}
                      </p>
                    </div>
                    <Route className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  </div>
                  <CardContent className="p-4">
                    {routingRules.length === 0 ? (
                      <p className="text-[13px] text-muted-foreground">
                        Smart name matching routes matching tickets automatically. Configure explicit rules in{' '}
                        <Link href="/admin/assignments" className="font-semibold text-primary hover:underline">
                          Routing &amp; SLA
                        </Link>
                        .
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {routingRules.map((rule) => (
                          <span
                            key={rule.category}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-3 py-1 text-[12px] font-semibold text-foreground dark:border-primary/30 dark:bg-primary/15"
                          >
                            <span>{getCategoryLabel(rule.category)}</span>
                            <span className="font-mono text-[12px] text-muted-foreground">
                              ({rule.autoAssign ? 'Auto' : 'Manual'})
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </PageContainer>
    </div>
  );
}
