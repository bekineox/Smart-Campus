'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Download,
  FileSearch,
  Loader2,
  MapPin,
  Route,
  Trash2,
  Zap,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { fetchWithAuth } from '@/lib/api';
import {
  fetchAllIssues,
  fetchIssuesPage,
  type FetchIssuesParams,
  type IssuesPageMeta,
  type IssueTabCounts,
} from '@/features/issues/utils/fetch-issues';
import { CAMPUS_ZONE_PRESETS } from '@/features/issues/utils/building-watch';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { cn, formatRelativeTime } from '@/lib/utils';
import { formatIssueTicketId, type IssueLike } from '@/lib/design-system';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { CardSkeletonList, TableSkeleton } from '@/components/ui/feedback/loading-state';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { ErrorState } from '@/components/ui/feedback/error-state';
import { IssueCard } from '@/features/issues/components/issue-card';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { WorkBlockerBadge } from '@/features/issues/components/WorkBlockerBadge';
import {
  QueueViewToggle,
  type QueueViewMode,
} from '@/features/issues/components/department-queue-view';
import { AdminBulkTriageBar } from '@/features/issues/components/AdminBulkTriageBar';
import { useAdminBulkTriage } from '@/features/issues/hooks/use-admin-bulk-triage';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { exportIssuesCsv } from '@/features/issues/utils/export-issues-csv';
import { getSlaInfo, slaPolicyToTargetMap } from '@/features/issues/utils/sla';
import type { SlaPolicyConfig } from '@smart-campus/shared';

type AdminIssueRow = IssueLike & {
  assignedDepartmentId?: string | null;
  assignedDepartment?: { id: string; name: string } | null;
  escalationCount?: number;
  createdAt: string;
  updatedAt: string;
};

interface DepartmentOption {
  id: string;
  name: string;
  isOperational: boolean;
}

type TriageTab = 'active' | 'unassigned' | 'breached' | 'critical' | 'resolved' | 'all';

const TRIAGE_TABS: Array<{ key: TriageTab; label: string }> = [
  { key: 'active', label: 'All Active' },
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'breached', label: 'SLA Breached' },
  { key: 'critical', label: 'Critical' },
  { key: 'resolved', label: 'Resolved & Closed' },
  { key: 'all', label: 'All Tickets' },
];

const SLA_PILL_STYLES: Record<ReturnType<typeof getSlaInfo>['state'], string> = {
  overdue: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300',
  'due-soon': 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300',
  'on-track': 'border-[var(--color-status-resolved-border)] bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]',
  verification: 'border-[var(--color-status-verification-border)] bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)]',
  resolved: 'border-border bg-secondary/70 text-muted-foreground',
  rejected: 'border-border bg-secondary/70 text-muted-foreground',
};

const PAGE_SIZE = 25;

async function fetchDepartments(): Promise<DepartmentOption[]> {
  const res = await fetchWithAuth('/api/auth/departments');
  if (!res.ok) {
    throw new Error('Failed to fetch departments');
  }
  return res.json();
}

function isClosedStatus(status: string) {
  return status === 'RESOLVED' || status === 'REJECTED';
}

function resolveTabFromSearchParams(params: URLSearchParams): TriageTab {
  const tabParam = params.get('tab') as TriageTab | null;
  if (tabParam && TRIAGE_TABS.some((t) => t.key === tabParam)) {
    return tabParam;
  }

  const rawStatus = params.get('status')?.trim().toUpperCase();
  if (!rawStatus) return 'active';
  if (rawStatus === 'ALL') return 'all';

  const statuses = rawStatus
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (statuses.length === 0) return 'active';

  const hasClosed = statuses.some(isClosedStatus);
  const hasOpen = statuses.some((s) => !isClosedStatus(s));
  if (hasClosed && !hasOpen) return 'resolved';
  if (hasClosed && hasOpen) return 'all';
  return 'active';
}

function IssuesPageContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const tabParam = searchParams.get('tab');
  const statusParam = searchParams.get('status');
  const [activeTab, setActiveTab] = useState<TriageTab>(() =>
    resolveTabFromSearchParams(searchParams)
  );
  const [viewMode, setViewMode] = useState<QueueViewMode>('table');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [routingIssueId, setRoutingIssueId] = useState<string | null>(null);
  const [escalatingIssueId, setEscalatingIssueId] = useState<string | null>(null);
  const [pendingDeleteIssue, setPendingDeleteIssue] = useState<AdminIssueRow | null>(null);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  useEffect(() => {
    if (!tabParam && !statusParam) return;
    setActiveTab(resolveTabFromSearchParams(searchParams));
    setCurrentPage(1);
  }, [tabParam, statusParam, searchParams]);

  const {
    filterParams,
    sortParams,
    updateFilters,
    clearFilters,
    hasActiveFilters,
  } = useIssueFilters<AdminIssueRow>(undefined, {
    defaultSort: 'createdAt',
    serverSide: true,
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [
    filterParams.search,
    filterParams.status,
    filterParams.category,
    filterParams.priority,
    filterParams.assignment,
    filterParams.building,
    sortParams.sortBy,
  ]);

  const serverQueryParams = useMemo<Omit<FetchIssuesParams, 'page' | 'limit'>>(() => {
    const params: Omit<FetchIssuesParams, 'page' | 'limit'> = {};

    if (activeTab === 'resolved') {
      params.status =
        filterParams.status && isClosedStatus(filterParams.status.toUpperCase())
          ? filterParams.status.toUpperCase()
          : 'RESOLVED,REJECTED';
    } else if (activeTab === 'all') {
      if (filterParams.status && filterParams.status !== 'ALL') {
        params.status = filterParams.status;
      }
    } else {
      params.status =
        filterParams.status &&
        filterParams.status !== 'ALL' &&
        !isClosedStatus(filterParams.status.toUpperCase())
          ? filterParams.status.toUpperCase()
          : 'ACTIVE';
    }

    if (activeTab === 'unassigned') {
      params.unassigned = true;
    } else if (departmentFilter !== 'ALL') {
      params.departmentId = departmentFilter;
    }

    if (activeTab === 'breached') {
      params.breached = true;
    }

    if (activeTab === 'critical') {
      params.priority = 'CRITICAL';
    } else if (filterParams.priority && filterParams.priority !== 'ALL') {
      params.priority = filterParams.priority;
    }

    if (filterParams.category && filterParams.category !== 'ALL') {
      params.category = filterParams.category;
    }
    if (filterParams.assignment && filterParams.assignment !== 'all') {
      params.assignment = filterParams.assignment;
    }
    if (filterParams.building && filterParams.building !== 'ALL') {
      params.building = filterParams.building;
    }
    if (filterParams.search?.trim()) {
      params.search = filterParams.search.trim();
    }
    if (sortParams.sortBy) {
      params.sortBy = sortParams.sortBy;
    }

    return params;
  }, [activeTab, departmentFilter, filterParams, sortParams.sortBy]);

  const {
    data: issuesPage,
    isLoading,
    isFetching,
    isError,
    error,
  } = useQuery<{ data: AdminIssueRow[]; meta: IssuesPageMeta; counts?: IssueTabCounts }, Error>({
    queryKey: ['adminIssues', currentPage, serverQueryParams],
    queryFn: () =>
      fetchIssuesPage<AdminIssueRow>({
        page: currentPage,
        limit: PAGE_SIZE,
        includeCounts: true,
        ...serverQueryParams,
      }),
    placeholderData: keepPreviousData,
  });

  const { data: departments = [] } = useQuery<DepartmentOption[], Error>({
    queryKey: ['departments'],
    queryFn: fetchDepartments,
  });

  const { data: slaPolicy } = useQuery<SlaPolicyConfig>({
    queryKey: ['admin-sla-policy'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/admin/sla-policy');
      if (!res.ok) throw new Error('Failed to load SLA policy');
      return res.json();
    },
  });

  const slaTargets = useMemo(() => slaPolicyToTargetMap(slaPolicy), [slaPolicy]);

  const operationalDepartments = useMemo(
    () => departments.filter((dept) => dept.isOperational !== false),
    [departments]
  );

  const {
    selectedIds,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    bulkSuccess,
    bulkError,
    setBulkSuccess,
    setBulkError,
    clearMessages,
    isBulkPending,
    handleBulkRoute,
    handleBulkUnassign,
    handleBulkPriority,
    handleBulkStatus,
  } = useAdminBulkTriage();

  const routeSingleMutation = useMutation({
    mutationFn: async ({
      issueId,
      departmentId,
    }: {
      issueId: string;
      departmentId: string | null;
    }) => {
      clearMessages();
      setRoutingIssueId(issueId);
      const res = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedDepartmentId: departmentId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to route issue');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setBulkSuccess('Updated department routing.');
    },
    onError: (err: Error) => {
      setBulkError(err.message);
    },
    onSettled: () => setRoutingIssueId(null),
  });

  const escalateMutation = useMutation({
    mutationFn: async (issueId: string) => {
      clearMessages();
      setEscalatingIssueId(issueId);
      const res = await fetchWithAuth(`/api/issues/${issueId}/escalate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bumpPriority: true }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to escalate issue');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setBulkSuccess('SLA escalation triggered and department managers alerted.');
    },
    onError: (err: Error) => {
      setBulkError(err.message);
    },
    onSettled: () => setEscalatingIssueId(null),
  });

  const deleteIssueMutation = useMutation({
    mutationFn: async (issueId: string) => {
      clearMessages();
      const res = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete issue');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setPendingDeleteIssue(null);
      setBulkSuccess('Ticket permanently deleted.');
    },
    onError: (err: Error) => {
      setPendingDeleteIssue(null);
      setBulkError(err.message);
    },
  });

  const issueList = useMemo(
    () => (Array.isArray(issuesPage?.data) ? issuesPage.data : []),
    [issuesPage]
  );

  const buildings = useMemo(() => {
    const set = new Set<string>(CAMPUS_ZONE_PRESETS);
    for (const issue of issueList) {
      const building = issue.location?.split('·')[0]?.trim();
      if (building) set.add(building);
    }
    return Array.from(set).sort();
  }, [issueList]);

  const tabCounts = useMemo<Record<TriageTab, number>>(() => {
    if (issuesPage?.counts) {
      return issuesPage.counts;
    }
    const totalFallback = issuesPage?.meta?.total ?? issueList.length;
    return {
      active: activeTab === 'active' ? totalFallback : 0,
      unassigned: activeTab === 'unassigned' ? totalFallback : 0,
      breached: activeTab === 'breached' ? totalFallback : 0,
      critical: activeTab === 'critical' ? totalFallback : 0,
      resolved: activeTab === 'resolved' ? totalFallback : 0,
      all: totalFallback,
    };
  }, [issuesPage, activeTab, issueList.length]);

  const visibleIssues = issueList;
  const paginationMeta = issuesPage?.meta ?? {
    total: visibleIssues.length,
    page: currentPage,
    limit: PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(visibleIssues.length / PAGE_SIZE)),
  };
  const paginatedIssues = {
    items: visibleIssues,
    total: paginationMeta.total,
    page: paginationMeta.page,
    totalPages: Math.max(1, paginationMeta.totalPages || 1),
  };

  const visibleIds = useMemo(
    () => paginatedIssues.items.map((i) => i.id),
    [paginatedIssues.items]
  );
  const allVisibleSelected =
    paginatedIssues.items.length > 0 &&
    paginatedIssues.items.every((issue) => selectedIds.has(issue.id));

  const handleExportCsv = async () => {
    if (isExportingCsv) return;
    setIsExportingCsv(true);
    try {
      const allMatching = await fetchAllIssues<AdminIssueRow>({
        ...serverQueryParams,
        limit: 100,
      });
      exportIssuesCsv('campus-issues', allMatching);
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : 'Failed to export CSV');
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handleTabChange = (nextTab: TriageTab) => {
    setActiveTab(nextTab);
    setCurrentPage(1);
    if (filterParams.status) {
      updateFilters({ status: undefined });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar />
      <PageContainer>
        <PageHeader className="mb-6">
          <div className="space-y-1">
            <PageHeaderHeading>Issues &amp; Bulk Triage</PageHeaderHeading>
            <PageHeaderDescription>
              Monitor all campus tickets, isolate SLA breaches, and bulk-route or reprioritize work across departments.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions className="flex flex-wrap items-center gap-2">
            <QueueViewToggle value={viewMode} onChange={setViewMode} showRouteOption={false} />
            <Link
              href="/admin/assignments?tab=rules"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-9 gap-1.5')}
            >
              <Route className="h-3.5 w-3.5" />
              Routing &amp; SLA Rules
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              disabled={isLoading || isError || isExportingCsv || paginationMeta.total === 0}
              onClick={handleExportCsv}
            >
              {isExportingCsv ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Export CSV
            </Button>
          </PageHeaderActions>
        </PageHeader>

        {/* Triage Queue Tabs & Department Filter */}
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Issue triage queues"
          >
            {TRIAGE_TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const isAlert = tab.key === 'breached' && tabCounts.breached > 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabChange(tab.key)}
                  className={cn(
                    'touch-target inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    isActive
                      ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                      : isAlert
                      ? 'border-rose-500/30 bg-rose-500/5 text-rose-700 hover:bg-rose-500/10 dark:text-rose-300'
                      : 'border-border bg-card text-muted-foreground hover:bg-[var(--surface-hover)] hover:text-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[12px] font-semibold tabular-nums',
                      isActive
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : isAlert
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-secondary text-foreground'
                    )}
                  >
                    {tabCounts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by assigned department"
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All Departments</option>
              <option value="UNASSIGNED">Unassigned Only</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <IssueFilterBar
          filterParams={filterParams}
          sortParams={sortParams}
          hasActiveFilters={hasActiveFilters || departmentFilter !== 'ALL'}
          updateFilters={updateFilters}
          clearFilters={() => {
            setDepartmentFilter('ALL');
            clearFilters();
          }}
          showSortFilter
          buildings={buildings}
          isBusy={isFetching}
        />

        {bulkError && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
            <span>{bulkError}</span>
            <button type="button" onClick={clearMessages} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {bulkSuccess && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-4 py-2.5 text-sm text-[var(--color-status-open-fg)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-sky-300">
            <span>{bulkSuccess}</span>
            <button type="button" onClick={clearMessages} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {selectedIds.size > 0 && (
          <div className="mt-4">
            <AdminBulkTriageBar
              selectedCount={selectedIds.size}
              departments={operationalDepartments}
              isSubmitting={isBulkPending}
              onBulkRoute={handleBulkRoute}
              onBulkUnassign={handleBulkUnassign}
              onBulkPriority={handleBulkPriority}
              onBulkStatus={handleBulkStatus}
              onClearSelection={clearSelection}
            />
          </div>
        )}

        <div className="mt-5" aria-busy={isFetching || undefined}>
          {isLoading ? (
            viewMode === 'table' ? (
              <TableSkeleton rows={6} />
            ) : (
              <CardSkeletonList count={6} />
            )
          ) : isError ? (
            <ErrorState description={error?.message} />
          ) : visibleIssues.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              title="No issues in this view"
              description="No tickets match your current triage tab and filters. Switch tabs or clear filters to view other issues."
              action={
                activeTab !== 'all' ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => handleTabChange('all')}>
                    Show All Tickets
                  </Button>
                ) : (
                  <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                )
              }
            />
          ) : viewMode === 'cards' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {paginatedIssues.items.map((issue) => (
                  <IssueCard key={issue.id} issue={issue} href={`/admin/issues/${issue.id}`} />
                ))}
              </div>
              <PaginationBar
                page={paginatedIssues.page}
                totalPages={paginatedIssues.totalPages}
                totalItems={paginatedIssues.total}
                pageSize={25}
                onPageChange={setCurrentPage}
                isBusy={isFetching}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-lg border border-border bg-card shadow-[inset_0_1px_0_var(--specular-edge)]">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      <th className="w-10 py-2.5 pl-4 pr-1">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={(e) => toggleSelectAll(visibleIds, e.target.checked)}
                          aria-label="Select all visible issues"
                          className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                        />
                      </th>
                      <th className="py-2.5 pl-2 pr-3">Issue</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">Department</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">Priority</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">SLA Target</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">Status</th>
                      <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-[13px]">
                    {paginatedIssues.items.map((issue) => {
                      const ticketId = formatIssueTicketId(issue.id, issue.category);
                      const sla = getSlaInfo(
                        {
                          status: issue.status,
                          priority: issue.priority,
                          createdAt: issue.createdAt,
                          updatedAt: issue.updatedAt,
                        },
                        slaTargets
                      );
                      const isSelected = selectedIds.has(issue.id);
                      const isOverdue = sla.state === 'overdue';
                      const closed = isClosedStatus(issue.status);
                      const isRoutingThis = routingIssueId === issue.id;
                      const isEscalatingThis = escalatingIssueId === issue.id;

                      return (
                        <tr
                          key={issue.id}
                          className={cn(
                            'group transition-colors',
                            isSelected
                              ? 'bg-[var(--accent-signal-soft)]/50 hover:bg-[var(--accent-signal-soft)]'
                              : isOverdue
                              ? 'bg-rose-500/[0.025] hover:bg-rose-500/[0.05]'
                              : 'hover:bg-[var(--surface-hover)]'
                          )}
                        >
                          <td className="py-3 pl-4 pr-1 align-middle">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(issue.id)}
                              aria-label={`Select ${issue.title}`}
                              className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                            />
                          </td>
                          <td className="py-3 pl-2 pr-3 align-middle">
                            <div className="flex items-start gap-2.5">
                              <CategoryIconBadge category={issue.category} size="sm" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-[12px] font-semibold text-muted-foreground">
                                    {ticketId}
                                  </span>
                                  {Boolean(issue.escalationCount && issue.escalationCount > 0) && (
                                    <Badge
                                      variant="outline"
                                      className="h-5 border-rose-500/30 bg-rose-500/10 px-1.5 text-[12px] leading-none text-rose-700 dark:text-rose-300"
                                    >
                                      Escalated ×{issue.escalationCount}
                                    </Badge>
                                  )}
                                </div>
                                <Link
                                  href={`/admin/issues/${issue.id}`}
                                  className="mt-0.5 block max-w-[300px] truncate font-medium text-foreground hover:text-primary hover:underline"
                                >
                                  {issue.title}
                                </Link>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                                  <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    {issue.location}
                                  </span>
                                  <span>·</span>
                                  <span>{formatRelativeTime(issue.createdAt)}</span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 align-middle">
                            <div className="flex items-center gap-1.5">
                              <select
                                aria-label={`Assign department for ${issue.title}`}
                                value={issue.assignedDepartmentId ?? ''}
                                disabled={isRoutingThis || closed}
                                onChange={(e) => {
                                  const nextDept = e.target.value || null;
                                  routeSingleMutation.mutate({
                                    issueId: issue.id,
                                    departmentId: nextDept,
                                  });
                                }}
                                className="h-8 max-w-[170px] rounded-lg border border-input bg-card px-2 text-xs font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                              >
                                <option value="">Unassigned</option>
                                {operationalDepartments.map((dept) => (
                                  <option key={dept.id} value={dept.id}>
                                    {dept.name}
                                  </option>
                                ))}
                              </select>
                              {isRoutingThis && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3 align-middle whitespace-nowrap">
                            <PriorityBadge priority={issue.priority} />
                          </td>
                          <td className="px-3 py-3 align-middle whitespace-nowrap">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] font-medium',
                                SLA_PILL_STYLES[sla.state]
                              )}
                              title={sla.detailText}
                            >
                              {isOverdue && <AlertTriangle className="h-3 w-3 shrink-0" />}
                              {sla.statusText}
                            </span>
                          </td>
                          <td className="px-3 py-3 align-middle whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge status={issue.status} />
                              {issue.blocker && <WorkBlockerBadge blocker={issue.blocker} compact />}
                            </div>
                          </td>
                          <td className="py-3 pl-3 pr-4 align-middle text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {!closed && isOverdue && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isEscalatingThis}
                                  onClick={() => escalateMutation.mutate(issue.id)}
                                  className="h-7 gap-1 border-rose-500/30 bg-rose-500/5 px-2 text-xs text-rose-700 hover:bg-rose-500/15 dark:text-rose-300"
                                >
                                  {isEscalatingThis ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Zap className="h-3 w-3" />
                                  )}
                                  Escalate
                                </Button>
                              )}
                              <Link
                                href={`/admin/issues/${issue.id}`}
                                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-7 px-2 text-xs')}
                              >
                                Inspect
                                <ArrowRight className="ml-1 h-3 w-3" />
                              </Link>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                aria-label={`Delete ${issue.title}`}
                                title="Delete ticket"
                                onClick={() => setPendingDeleteIssue(issue)}
                                className="h-7 w-7 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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
            </div>
            <PaginationBar
              page={paginatedIssues.page}
              totalPages={paginatedIssues.totalPages}
              totalItems={paginatedIssues.total}
              pageSize={25}
              onPageChange={setCurrentPage}
              isBusy={isFetching}
            />
          </div>
          )}
        </div>
      </PageContainer>

      <ConfirmDialog
        open={Boolean(pendingDeleteIssue)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteIssue(null);
        }}
        title="Delete Issue Permanently?"
        description={
          pendingDeleteIssue
            ? `Are you sure you want to permanently delete "${pendingDeleteIssue.title}"? All comments, photos, and notifications for this ticket will be removed.`
            : ''
        }
        confirmLabel="Delete Ticket"
        variant="destructive"
        isPending={deleteIssueMutation.isPending}
        onConfirm={() => {
          if (pendingDeleteIssue) {
            deleteIssueMutation.mutate(pendingDeleteIssue.id);
          }
        }}
      />
    </div>
  );
}

export default function AdminAllIssuesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <PageTopbar />
          <PageContainer>
            <CardSkeletonList count={6} />
          </PageContainer>
        </div>
      }
    >
      <IssuesPageContent />
    </Suspense>
  );
}
