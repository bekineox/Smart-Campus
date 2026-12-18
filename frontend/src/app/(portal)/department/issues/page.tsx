'use client';

import { Suspense, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList, Download, Loader2, Play, Sparkles, UserCheck, Users, X } from 'lucide-react';
import type { StaffAvailability } from '@/shared';
import {
  buildBalancedAssignments,
  formatTechnicianOptionLabel,
} from '@/features/departments/utils/staff-workload';
import { ShiftAvailabilityMenu } from '@/features/departments/components/ShiftAvailabilityMenu';
import { fetchWithAuth } from '@/lib/api';
import { fetchAllIssues, paginateItems } from '@/features/issues/utils/fetch-issues';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { cn } from '@/lib/utils';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { Button, ButtonLink } from '@/components/ui/button';
import {
  DepartmentQueueView,
  QueueViewToggle,
  type QueueIssueItem,
  type QueueViewMode,
  type StaffOption,
} from '@/features/issues/components/department-queue-view';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';
import { getSlaInfo } from '@/features/issues/utils/sla';
import { exportIssuesCsv } from '@/features/issues/utils/export-issues-csv';
import { isPoolClaimableTicket } from '@/features/issues/utils/issue-permissions';
import {
  ShiftRunSheetModal,
  ShiftRunSheetPrintView,
} from '@/features/issues/components/ShiftRunSheet';

type QueueTab =
  | 'active'
  | 'unassigned'
  | 'pool'
  | 'overdue'
  | 'in_progress'
  | 'verification'
  | 'resolved'
  | 'all';

function isIssueActive(issue: QueueIssueItem) {
  return issue.status !== 'RESOLVED' && issue.status !== 'REJECTED';
}

function isIssueOverdueOrUrgent(issue: QueueIssueItem) {
  if (!isIssueActive(issue)) return false;
  const sla = getSlaInfo({
    status: issue.status,
    priority: issue.priority,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
  });
  return (
    sla.state === 'overdue' ||
    sla.state === 'due-soon' ||
    issue.priority === 'CRITICAL'
  );
}

function DepartmentWorkQueueContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const viewParam = searchParams.get('view');
  const viewMode: QueueViewMode =
    viewParam === 'cards' ? 'cards' : viewParam === 'route' ? 'route' : 'table';

  const [isRunSheetOpen, setIsRunSheetOpen] = useState(
    () => searchParams.get('runSheet') === '1'
  );
  const [runSheetScopeOverride, setRunSheetScopeOverride] = useState<'mine' | 'all' | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStaffId, setBulkStaffId] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const setViewMode = (nextView: QueueViewMode) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextView === 'table') {
      params.delete('view');
    } else {
      params.set('view', nextView);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const staffIdFilter = searchParams.get('staffId') || '';
  const tabParam = searchParams.get('tab') as QueueTab | null;
  const hasUrlStatusOrPriority = Boolean(
    searchParams.get('status') || searchParams.get('priority') || searchParams.get('search')
  );
  const activeTab: QueueTab = tabParam || (hasUrlStatusOrPriority ? 'all' : 'active');

  const { data: userProfile } = useQuery<{
    id: string;
    name?: string | null;
    isManager?: boolean;
    availability?: StaffAvailability;
    specialty?: string | null;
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

  const { data: allIssues = [], isLoading, isFetching } = useQuery<QueueIssueItem[]>({
    queryKey: ['department-all-issues'],
    queryFn: () =>
      fetchAllIssues<QueueIssueItem>(
        { limit: 100 },
        { onUnauthorized: () => router.push('/login') }
      ),
  });

  const { data: staffMembers = [] } = useQuery<StaffOption[]>({
    queryKey: ['department-staff-members'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/users/department-staff');
      if (!response.ok) return [];
      return response.json();
    },
    enabled: isManager,
  });

  const invalidateQueueQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
    queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['department-staff-members'] });
    queryClient.invalidateQueries({ queryKey: ['department-staff'] });
  };

  const assignStaffMutation = useMutation({
    mutationFn: async ({ issueId, staffId }: { issueId: string; staffId: string }) => {
      setActionError(null);
      setActionSuccess(null);
      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedStaffId: staffId || null }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update assignment');
      }
      return response.json();
    },
    onSuccess: () => invalidateQueueQueries(),
    onError: (err: Error) => setActionError(err.message),
  });

  const bulkAssignMutation = useMutation({
    mutationFn: async ({ issueIds, staffId }: { issueIds: string[]; staffId: string }) => {
      setActionError(null);
      setActionSuccess(null);
      const results = await Promise.allSettled(
        issueIds.map(async (issueId) => {
          const response = await fetchWithAuth(`/api/issues/${issueId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ assignedStaffId: staffId || null }),
          });
          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message || 'Assignment failed');
          }
          return response.json();
        })
      );

      const failed = results.filter((r) => r.status === 'rejected').length;
      const succeeded = results.length - failed;
      if (succeeded === 0) {
        throw new Error('Failed to assign selected tickets.');
      }
      return { succeeded, failed };
    },
    onSuccess: ({ succeeded, failed }) => {
      invalidateQueueQueries();
      setSelectedIds(new Set());
      const staffName =
        staffMembers.find((m) => m.id === bulkStaffId)?.name ?? 'Unassigned';
      setActionSuccess(
        failed > 0
          ? `Assigned ${succeeded} ticket(s) to ${staffName} (${failed} could not be updated).`
          : `Assigned ${succeeded} ticket(s) to ${staffName}.`
      );
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const bulkStartWorkMutation = useMutation({
    mutationFn: async (issueIds: string[]) => {
      setActionError(null);
      setActionSuccess(null);
      const results = await Promise.allSettled(
        issueIds.map(async (issueId) => {
          const response = await fetchWithAuth(`/api/issues/${issueId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'IN_PROGRESS' }),
          });
          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message || 'Status update failed');
          }
          return response.json();
        })
      );
      const failed = results.filter((r) => r.status === 'rejected').length;
      const succeeded = results.length - failed;
      if (succeeded === 0) {
        throw new Error('Failed to start work on selected tickets.');
      }
      return { succeeded, failed };
    },
    onSuccess: ({ succeeded, failed }) => {
      invalidateQueueQueries();
      setSelectedIds(new Set());
      setActionSuccess(
        failed > 0
          ? `Moved ${succeeded} ticket(s) to In Progress (${failed} skipped).`
          : `Moved ${succeeded} ticket(s) to In Progress.`
      );
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const startWorkMutation = useMutation({
    mutationFn: async (issueId: string) => {
      setActionError(null);
      setActionSuccess(null);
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
    onSuccess: () => invalidateQueueQueries(),
    onError: (err: Error) => setActionError(err.message),
  });

  const claimIssueMutation = useMutation({
    mutationFn: async (issueId: string) => {
      setActionError(null);
      setActionSuccess(null);
      const response = await fetchWithAuth(`/api/issues/${issueId}/claim`, {
        method: 'POST',
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to claim ticket');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateQueueQueries();
      setActionSuccess('Claimed ticket and assigned to your queue as Lead Technician.');
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const escalateIssueMutation = useMutation({
    mutationFn: async (issueId: string) => {
      setActionError(null);
      setActionSuccess(null);
      const response = await fetchWithAuth(`/api/issues/${issueId}/escalate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bumpPriority: true }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to escalate ticket');
      }
      return response.json() as Promise<{ id: string; priority: string; escalationCount: number }>;
    },
    onSuccess: (updated) => {
      invalidateQueueQueries();
      setActionSuccess(
        `Escalated SLA (Priority: ${updated.priority} · Escalated ${updated.escalationCount}×).`
      );
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const bulkAutoBalanceMutation = useMutation({
    mutationFn: async (issueIds: string[]) => {
      setActionError(null);
      setActionSuccess(null);
      const assignments = buildBalancedAssignments(issueIds, staffMembers);
      if (assignments.length === 0) {
        throw new Error('No technicians are currently available (Available or On Site) for balanced dispatch.');
      }

      const results = await Promise.allSettled(
        assignments.map(async ({ issueId, staffId }) => {
          const response = await fetchWithAuth(`/api/issues/${issueId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ assignedStaffId: staffId }),
          });
          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message || 'Balanced assignment failed');
          }
          return response.json();
        })
      );

      const failed = results.filter((r) => r.status === 'rejected').length;
      const succeeded = results.length - failed;
      if (succeeded === 0) {
        throw new Error('Failed to auto-assign selected tickets.');
      }
      return { succeeded, failed };
    },
    onSuccess: ({ succeeded, failed }) => {
      invalidateQueueQueries();
      setSelectedIds(new Set());
      setActionSuccess(
        failed > 0
          ? `Balanced ${succeeded} ticket(s) across available technicians (${failed} skipped).`
          : `Auto-assigned ${succeeded} ticket(s) evenly across available technicians.`
      );
    },
    onError: (err: Error) => setActionError(err.message),
  });

  const staffScopedIssues = useMemo(() => {
    if (!staffIdFilter) return allIssues;
    return allIssues.filter(
      (issue) =>
        (issue.assignedStaffId || issue.assignedStaff?.id) === staffIdFilter ||
        issue.helpers?.some((h) => h.userId === staffIdFilter)
    );
  }, [allIssues, staffIdFilter]);

  const personalIssues = useMemo(
    () => (isManager ? staffScopedIssues : staffScopedIssues.filter((i) => !isPoolClaimableTicket(i))),
    [isManager, staffScopedIssues]
  );

  const tabCounts = useMemo(() => {
    return {
      active: personalIssues.filter(isIssueActive).length,
      unassigned: staffScopedIssues.filter(
        (i) => isIssueActive(i) && !(i.assignedStaffId || i.assignedStaff?.id)
      ).length,
      pool: staffScopedIssues.filter(isPoolClaimableTicket).length,
      overdue: personalIssues.filter(isIssueOverdueOrUrgent).length,
      in_progress: personalIssues.filter((i) => i.status === 'IN_PROGRESS').length,
      verification: personalIssues.filter((i) => i.status === 'VERIFICATION').length,
      resolved: personalIssues.filter((i) => i.status === 'RESOLVED').length,
      all: personalIssues.length,
    };
  }, [personalIssues, staffScopedIssues]);

  const tabScopedIssues = useMemo(() => {
    switch (activeTab) {
      case 'active':
        return personalIssues.filter(isIssueActive);
      case 'unassigned':
        return staffScopedIssues.filter(
          (i) => isIssueActive(i) && !(i.assignedStaffId || i.assignedStaff?.id)
        );
      case 'pool':
        return staffScopedIssues.filter(isPoolClaimableTicket);
      case 'overdue':
        return personalIssues.filter(isIssueOverdueOrUrgent);
      case 'in_progress':
        return personalIssues.filter((i) => i.status === 'IN_PROGRESS');
      case 'verification':
        return personalIssues.filter((i) => i.status === 'VERIFICATION');
      case 'resolved':
        return personalIssues.filter((i) => i.status === 'RESOLVED');
      default:
        return personalIssues;
    }
  }, [personalIssues, staffScopedIssues, activeTab]);

  const { filterParams, sortParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } =
    useIssueFilters(tabScopedIssues);

  const paginatedIssues = useMemo(
    () => paginateItems(filteredIssues, currentPage, 25),
    [filteredIssues, currentPage]
  );

  const displayedIssues = viewMode === 'route' ? filteredIssues : paginatedIssues.items;

  const visibleIdSet = useMemo(() => new Set(displayedIssues.map((i) => i.id)), [displayedIssues]);
  const selectedVisibleIssues = useMemo(
    () => displayedIssues.filter((i) => selectedIds.has(i.id)),
    [displayedIssues, selectedIds]
  );
  const selectedAssignedIssues = useMemo(
    () => selectedVisibleIssues.filter((i) => i.status === 'ASSIGNED'),
    [selectedVisibleIssues]
  );

  const handleToggleSelect = (issueId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(issueId)) {
        next.delete(issueId);
      } else {
        next.add(issueId);
      }
      return next;
    });
  };

  const handleToggleSelectAll = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        displayedIssues.forEach((issue) => next.add(issue.id));
      } else {
        visibleIdSet.forEach((id) => next.delete(id));
      }
      return next;
    });
  };

  const handleSelectTab = (tab: QueueTab) => {
    setSelectedIds(new Set());
    const params = new URLSearchParams(searchParams.toString());
    params.delete('status');
    if (tab === 'active') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const clearStaffFilter = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('staffId');
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const selectedTechnicianName = staffIdFilter
    ? staffMembers.find((m) => m.id === staffIdFilter)?.name ?? 'Selected Technician'
    : null;

  const tabs: Array<{ key: QueueTab; label: string; count: number; alert?: boolean }> = [
    { key: 'active', label: isManager ? 'All Active' : 'My Tasks', count: tabCounts.active },
    ...(isManager
      ? [
          {
            key: 'unassigned' as QueueTab,
            label: 'Unassigned',
            count: tabCounts.unassigned,
            alert: tabCounts.unassigned > 0,
          },
        ]
      : [
          {
            key: 'pool' as QueueTab,
            label: 'Open Pool',
            count: tabCounts.pool,
            alert: tabCounts.pool > 0,
          },
        ]),
    {
      key: 'overdue',
      label: 'SLA / Critical',
      count: tabCounts.overdue,
      alert: tabCounts.overdue > 0,
    },
    { key: 'in_progress', label: 'In Progress', count: tabCounts.in_progress },
    { key: 'verification', label: 'Verification', count: tabCounts.verification },
    { key: 'resolved', label: 'Resolved', count: tabCounts.resolved },
    { key: 'all', label: 'All Tickets', count: tabCounts.all },
  ];

  const isBulkBusy =
    bulkAssignMutation.isPending ||
    bulkStartWorkMutation.isPending ||
    bulkAutoBalanceMutation.isPending;

  const hasPersonalAssignedActive = useMemo(
    () =>
      allIssues.some(
        (i) =>
          isIssueActive(i) &&
          ((i.assignedStaffId || i.assignedStaff?.id) === userProfile?.id ||
            i.helpers?.some((h) => h.userId === userProfile?.id))
      ),
    [allIssues, userProfile?.id]
  );

  const effectiveRunSheetScope: 'mine' | 'all' =
    runSheetScopeOverride ?? (isManager && !hasPersonalAssignedActive ? 'all' : 'mine');

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <div className="print:hidden">
        <PageTopbar title="Work Queue" subtitle="Unified department triage & task execution" />
      </div>
      <PageContainer>
        <div className="space-y-6 print:hidden">
        <PageHeader>
          <div>
            <PageHeaderHeading>
              {isManager ? 'Department Work Queue' : 'My Work Queue'}
            </PageHeaderHeading>
            <PageHeaderDescription>
              {isManager
                ? 'Triage incoming tickets, bulk-dispatch technicians, and export maintenance logs.'
                : 'Start assigned work, monitor SLA targets, and submit completion proof.'}
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            {userProfile && (
              <ShiftAvailabilityMenu
                availability={userProfile.availability ?? 'AVAILABLE'}
                onSuccessMessage={(msg) => {
                  setActionError(null);
                  setActionSuccess(msg);
                }}
                onErrorMessage={(msg) => {
                  setActionSuccess(null);
                  setActionError(msg);
                }}
              />
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 font-semibold"
              disabled={isLoading || allIssues.length === 0}
              onClick={() => setIsRunSheetOpen(true)}
            >
              <ClipboardList className="h-3.5 w-3.5 text-primary" />
              My Shift Run Sheet
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              disabled={isLoading || filteredIssues.length === 0}
              onClick={() => exportIssuesCsv('department-work-queue', filteredIssues)}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            {isManager && (
              <ButtonLink
                href="/department/team"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
              >
                <Users className="h-3.5 w-3.5" />
                Team &amp; Workload
              </ButtonLink>
            )}
            <QueueViewToggle value={viewMode} onChange={setViewMode} />
          </PageHeaderActions>
        </PageHeader>

        {actionError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-2.5 text-[13px] font-medium text-destructive"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="rounded p-1 hover:bg-destructive/15"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {actionSuccess && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--color-status-open-fg)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-sky-300"
          >
            <span className="inline-flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" />
              {actionSuccess}
            </span>
            <button
              type="button"
              onClick={() => setActionSuccess(null)}
              className="rounded p-1 hover:bg-[var(--surface-hover)]"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {selectedTechnicianName && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-4 py-2.5 text-[13px]">
            <span className="font-medium text-foreground">
              Filtered by technician:{' '}
              <span className="font-semibold text-primary dark:text-sky-300">{selectedTechnicianName}</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearStaffFilter}
              className="h-7 text-[12px]"
            >
              Clear filter
            </Button>
          </div>
        )}

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Work queue views"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectTab(tab.key)}
                className={cn(
                  'touch-target inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'border border-border bg-card text-muted-foreground hover:bg-accent/60 hover:text-accent-foreground'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[12px] font-semibold tabular-nums',
                    isSelected
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : tab.alert
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-secondary text-muted-foreground'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <IssueFilterBar
          filterParams={filterParams}
          sortParams={sortParams}
          hasActiveFilters={hasActiveFilters}
          updateFilters={updateFilters}
          clearFilters={clearFilters}
          showAssignmentFilter={isManager}
          isBusy={isFetching}
        />

        {isManager && selectedVisibleIssues.length > 0 && (
          <div
            role="region"
            aria-label="Bulk dispatch actions"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-4 py-3 shadow-[inset_0_1px_0_var(--specular-edge)]"
          >
            <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-2 text-[12px] font-bold text-primary-foreground tabular-nums">
                {selectedVisibleIssues.length}
              </span>
              <span>
                ticket{selectedVisibleIssues.length === 1 ? '' : 's'} selected
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select technician for bulk assignment"
                value={bulkStaffId}
                onChange={(e) => setBulkStaffId(e.target.value)}
                disabled={isBulkBusy}
                className="h-8 rounded-lg border border-input bg-card px-2.5 text-[13px] font-medium text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-ring"
              >
                <option value="">Set Unassigned</option>
                {staffMembers.map((staff) => (
                  <option key={staff.id} value={staff.id}>
                    {formatTechnicianOptionLabel(staff)}
                  </option>
                ))}
              </select>

              <Button
                type="button"
                size="sm"
                disabled={isBulkBusy}
                onClick={() =>
                  bulkAssignMutation.mutate({
                    issueIds: selectedVisibleIssues.map((i) => i.id),
                    staffId: bulkStaffId,
                  })
                }
                className="h-8 gap-1.5 text-[12px] font-semibold"
              >
                {bulkAssignMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5" />
                )}
                Assign Selected
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isBulkBusy || staffMembers.length === 0}
                onClick={() =>
                  bulkAutoBalanceMutation.mutate(selectedVisibleIssues.map((i) => i.id))
                }
                className="h-8 gap-1.5 bg-card text-[12px] font-semibold"
              >
                {bulkAutoBalanceMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                )}
                Auto-Assign Balanced
              </Button>

              {selectedAssignedIssues.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isBulkBusy}
                  onClick={() =>
                    bulkStartWorkMutation.mutate(
                      selectedAssignedIssues.map((i) => i.id)
                    )
                  }
                  className="h-8 gap-1.5 bg-card text-[12px] font-semibold"
                >
                  {bulkStartWorkMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  Start Work ({selectedAssignedIssues.length})
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isBulkBusy}
                onClick={() => setSelectedIds(new Set())}
                className="h-8 text-[12px]"
              >
                Clear
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
          <span>
            Showing{' '}
            <span className="font-semibold text-foreground tabular-nums">
              {filteredIssues.length}
            </span>{' '}
            ticket{filteredIssues.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div aria-busy={isFetching || undefined}>
          <DepartmentQueueView
            issues={displayedIssues}
            viewMode={viewMode}
            isLoading={isLoading}
          getHref={(id) => `/department/issues/${id}`}
          currentUserId={userProfile?.id}
          canAssignStaff={isManager}
          staffMembers={staffMembers}
          assigningIssueId={
            assignStaffMutation.isPending ? assignStaffMutation.variables?.issueId ?? null : null
          }
          onAssignStaff={(issueId, staffId) =>
            assignStaffMutation.mutate({ issueId, staffId })
          }
          updatingStatusIssueId={
            startWorkMutation.isPending ? startWorkMutation.variables ?? null : null
          }
          onStartWork={(issueId) => startWorkMutation.mutate(issueId)}
          claimingIssueId={
            claimIssueMutation.isPending ? claimIssueMutation.variables ?? null : null
          }
          onClaimIssue={(issueId) => claimIssueMutation.mutate(issueId)}
          escalatingIssueId={
            escalateIssueMutation.isPending ? escalateIssueMutation.variables ?? null : null
          }
          onEscalateIssue={isManager ? (issueId) => escalateIssueMutation.mutate(issueId) : undefined}
          selectable={isManager && viewMode === 'table'}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onOpenRunSheet={() => setIsRunSheetOpen(true)}
          emptyTitle={hasActiveFilters ? 'No matching tickets found' : 'Queue is clear'}
          emptyDescription={
            hasActiveFilters
              ? 'No tickets match your current search or filter criteria.'
              : 'There are currently no tickets in this queue view.'
          }
          emptyAction={
            hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Reset all filters
              </Button>
            ) : (
              <ButtonLink href="/department/dashboard" variant="outline" size="sm">
                Back to Dashboard
              </ButtonLink>
            )
          }
        />
        {viewMode !== 'route' && (
          <PaginationBar
            page={paginatedIssues.page}
            totalPages={paginatedIssues.totalPages}
            totalItems={paginatedIssues.total}
            pageSize={25}
            onPageChange={setCurrentPage}
            isBusy={isFetching}
          />
        )}
        </div>
        </div>

        <ShiftRunSheetModal
          open={isRunSheetOpen}
          onOpenChange={setIsRunSheetOpen}
          issues={allIssues}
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
          issues={allIssues}
          technicianName={userProfile?.name}
          departmentName={userProfile?.department?.name}
          currentUserId={userProfile?.id}
          scope={effectiveRunSheetScope}
        />
      </PageContainer>
    </div>
  );
}

export default function DepartmentIssuesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <PageTopbar title="Work Queue" />
          <PageContainer>
            <TableSkeleton rows={6} columns={6} />
          </PageContainer>
        </div>
      }
    >
      <DepartmentWorkQueueContent />
    </Suspense>
  );
}
