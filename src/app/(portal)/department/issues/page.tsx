'use client';

import { Suspense, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Users, X } from 'lucide-react';
import Link from 'next/link';
import { fetchWithAuth } from '@/lib/api';
import { cn } from '@/lib/utils';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { Button } from '@/components/ui/button';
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

type QueueTab =
  | 'active'
  | 'unassigned'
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

  const [viewMode, setViewMode] = useState<QueueViewMode>('table');
  const [actionError, setActionError] = useState<string | null>(null);

  const staffIdFilter = searchParams.get('staffId') || '';
  const tabParam = searchParams.get('tab') as QueueTab | null;
  const hasUrlStatusOrPriority = Boolean(
    searchParams.get('status') || searchParams.get('priority') || searchParams.get('search')
  );
  const activeTab: QueueTab = tabParam || (hasUrlStatusOrPriority ? 'all' : 'active');

  const { data: userProfile } = useQuery<{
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

  const { data: allIssues = [], isLoading } = useQuery<QueueIssueItem[]>({
    queryKey: ['department-all-issues'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues');
      if (!response.ok) {
        if (response.status === 401) router.push('/login');
        throw new Error('Failed to fetch issues');
      }
      const { data } = await response.json();
      return data;
    },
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

  const assignStaffMutation = useMutation({
    mutationFn: async ({ issueId, staffId }: { issueId: string; staffId: string }) => {
      setActionError(null);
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
    },
    onError: (err: Error) => {
      setActionError(err.message);
    },
  });

  const startWorkMutation = useMutation({
    mutationFn: async (issueId: string) => {
      setActionError(null);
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
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
    },
    onError: (err: Error) => {
      setActionError(err.message);
    },
  });

  const staffScopedIssues = useMemo(() => {
    if (!staffIdFilter) return allIssues;
    return allIssues.filter(
      (issue) => (issue.assignedStaffId || issue.assignedStaff?.id) === staffIdFilter
    );
  }, [allIssues, staffIdFilter]);

  const tabCounts = useMemo(() => {
    return {
      active: staffScopedIssues.filter(isIssueActive).length,
      unassigned: staffScopedIssues.filter(
        (i) => isIssueActive(i) && !(i.assignedStaffId || i.assignedStaff?.id)
      ).length,
      overdue: staffScopedIssues.filter(isIssueOverdueOrUrgent).length,
      in_progress: staffScopedIssues.filter((i) => i.status === 'IN_PROGRESS').length,
      verification: staffScopedIssues.filter((i) => i.status === 'VERIFICATION').length,
      resolved: staffScopedIssues.filter((i) => i.status === 'RESOLVED').length,
      all: staffScopedIssues.length,
    };
  }, [staffScopedIssues]);

  const tabScopedIssues = useMemo(() => {
    switch (activeTab) {
      case 'active':
        return staffScopedIssues.filter(isIssueActive);
      case 'unassigned':
        return staffScopedIssues.filter(
          (i) => isIssueActive(i) && !(i.assignedStaffId || i.assignedStaff?.id)
        );
      case 'overdue':
        return staffScopedIssues.filter(isIssueOverdueOrUrgent);
      case 'in_progress':
        return staffScopedIssues.filter((i) => i.status === 'IN_PROGRESS');
      case 'verification':
        return staffScopedIssues.filter((i) => i.status === 'VERIFICATION');
      case 'resolved':
        return staffScopedIssues.filter((i) => i.status === 'RESOLVED');
      default:
        return staffScopedIssues;
    }
  }, [staffScopedIssues, activeTab]);

  const { filterParams, sortParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } =
    useIssueFilters(tabScopedIssues);

  const handleSelectTab = (tab: QueueTab) => {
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
    { key: 'active', label: 'All Active', count: tabCounts.active },
    ...(isManager
      ? [
          {
            key: 'unassigned' as QueueTab,
            label: 'Unassigned',
            count: tabCounts.unassigned,
            alert: tabCounts.unassigned > 0,
          },
        ]
      : []),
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

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Work Queue" subtitle="Unified department triage & task execution" />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>
              {isManager ? 'Department Work Queue' : 'My Work Queue'}
            </PageHeaderHeading>
            <PageHeaderDescription>
              {isManager
                ? 'Triage incoming tickets, assign technicians inline, and track SLA deadlines.'
                : 'Start assigned work, monitor SLA targets, and submit completion proof.'}
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            {isManager && (
              <Link href="/department/team">
                <Button variant="outline" size="sm" className="h-9 gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Team &amp; Workload
                </Button>
              </Link>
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

        {selectedTechnicianName && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/[0.06] px-4 py-2.5 text-[13px]">
            <span className="font-medium text-foreground">
              Filtered by technician:{' '}
              <span className="font-semibold text-primary">{selectedTechnicianName}</span>
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={clearStaffFilter} className="h-7 text-[12px]">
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
                  'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'border border-border bg-card text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[11px] font-semibold tabular-nums',
                    isSelected
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : tab.alert
                      ? 'bg-amber-500/15 text-amber-700'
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
        />

        <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
          <span>
            Showing{' '}
            <span className="font-semibold text-foreground tabular-nums">
              {filteredIssues.length}
            </span>{' '}
            ticket{filteredIssues.length !== 1 ? 's' : ''}
          </span>
        </div>

        <DepartmentQueueView
          issues={filteredIssues}
          viewMode={viewMode}
          isLoading={isLoading}
          getHref={(id) => `/department/issues/${id}`}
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
            ) : undefined
          }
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
          <Topbar title="Work Queue" />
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
