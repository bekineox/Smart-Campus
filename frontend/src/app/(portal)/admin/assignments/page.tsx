'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  BellRing,
  Clock,
  Download,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import {
  fetchAllIssues,
  fetchIssuesPage,
  type FetchIssuesParams,
  type IssuesPageMeta,
  type IssueTabCounts,
} from '@/features/issues/utils/fetch-issues';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { formatIssueTicketId, type IssueStatus } from '@/lib/design-system';
import { cn, formatRelativeTime } from '@/lib/utils';
import { getSlaInfo, slaPolicyToTargetMap } from '@/features/issues/utils/sla';
import { exportIssuesCsv } from '@/features/issues/utils/export-issues-csv';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { AdminBulkTriageBar } from '@/features/issues/components/AdminBulkTriageBar';
import { useAdminBulkTriage } from '@/features/issues/hooks/use-admin-bulk-triage';
import { CategoryRoutingRulesPanel } from '@/features/routing/components/CategoryRoutingRulesPanel';
import { SlaPolicyPanel } from '@/features/routing/components/SlaPolicyPanel';
import type { SlaPolicyConfig } from '@smart-campus/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { StatusBadge } from '@/components/ui/status-badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { useToast } from '@/components/providers/toast-provider';

type Issue = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: IssueStatus;
  priority: string;
  location: string;
  assignedDepartmentId?: string | null;
  assignedDepartment?: { name: string } | null;
  affectedStudentsCount?: number;
  supportVotesCount?: number;
  escalatedAt?: string | null;
  escalationCount?: number;
  createdAt: string;
  updatedAt: string;
};

type Department = {
  id: string;
  name: string;
  isOperational?: boolean;
};

const PAGE_SIZE = 25;

type QueueTab = 'unassigned' | 'breached' | 'critical' | 'active' | 'rules' | 'sla-policy';

const VALID_TABS = new Set<QueueTab>([
  'unassigned',
  'breached',
  'critical',
  'active',
  'rules',
  'sla-policy',
]);

function AssignmentsContent() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const toast = useToast();

  const initialTabParam = searchParams.get('tab') as QueueTab | null;
  const [selectedDepts, setSelectedDepts] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<QueueTab>(
    initialTabParam && VALID_TABS.has(initialTabParam) ? initialTabParam : 'unassigned'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const {
    selectedIds,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    isBulkPending,
    handleBulkRoute,
    handleBulkUnassign,
    handleBulkPriority,
    handleBulkStatus,
  } = useAdminBulkTriage({
    onSuccess: (msg) => toast.success(msg),
    onError: (msg) => toast.error(msg),
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  const serverQueryParams = useMemo<Omit<FetchIssuesParams, 'page' | 'limit'>>(() => {
    const params: Omit<FetchIssuesParams, 'page' | 'limit'> = {
      status: 'ACTIVE',
      sortBy: 'priority',
      sortOrder: 'desc',
    };
    if (activeTab === 'unassigned') {
      params.unassigned = true;
    } else if (activeTab === 'breached') {
      params.breached = true;
    } else if (activeTab === 'critical') {
      params.priority = 'CRITICAL';
    }
    if (searchQuery.trim()) {
      params.search = searchQuery.trim();
    }
    return params;
  }, [activeTab, searchQuery]);

  const {
    data: issuesPage,
    isLoading: isIssuesLoading,
    refetch: refetchIssues,
    isFetching,
  } = useQuery<{ data: Issue[]; meta: IssuesPageMeta; counts?: IssueTabCounts }>({
    queryKey: ['admin-issues-assignments', currentPage, serverQueryParams],
    queryFn: () =>
      fetchIssuesPage<Issue>({
        page: currentPage,
        limit: PAGE_SIZE,
        includeCounts: true,
        ...serverQueryParams,
      }),
    placeholderData: keepPreviousData,
  });

  const issues = useMemo(
    () => (Array.isArray(issuesPage?.data) ? issuesPage.data : []),
    [issuesPage]
  );

  const { data: departments = [], isLoading: isDeptsLoading } = useQuery<Department[]>({
    queryKey: ['admin-departments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments');
      if (!res.ok) throw new Error('Failed to fetch departments');
      const allDepts = await res.json();
      return allDepts.filter((dept: Department) => dept.isOperational);
    },
  });

  const assignMutation = useMutation({
    mutationFn: async ({ issueId, departmentId }: { issueId: string; departmentId: string }) => {
      const res = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignedDepartmentId: departmentId,
          status: 'ASSIGNED',
        }),
      });
      if (!res.ok) throw new Error('Failed to assign issue');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success('Issue assigned to department.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error assigning issue.');
    },
  });

  const autoRouteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/admin/routing-rules/apply', {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to auto-route unassigned issues');
      }
      return res.json() as Promise<{ routedCount: number; scannedCount: number }>;
    },
    onSuccess: ({ routedCount }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      if (routedCount > 0) {
        toast.success(`Auto-routed ${routedCount} unassigned ticket(s) via category rules.`);
      } else {
        toast.info('No unassigned tickets matched active auto-routing rules.');
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const escalateMutation = useMutation({
    mutationFn: async (issueId: string) => {
      const res = await fetchWithAuth(`/api/issues/${issueId}/escalate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bumpPriority: true }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to escalate issue');
      }
      return res.json() as Promise<{ id: string; priority: string; escalationCount: number }>;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success(
        `SLA Escalation sent to managers (Priority: ${updated.priority} · Escalated ${updated.escalationCount}×).`
      );
    },
    onError: (err: Error) => toast.error(err.message || 'Escalation failed'),
  });

  const handleAssign = (issueId: string) => {
    const deptId = selectedDepts[issueId];
    if (!deptId) return;
    assignMutation.mutate({ issueId, departmentId: deptId });
  };

  const { data: slaPolicy } = useQuery<SlaPolicyConfig>({
    queryKey: ['admin-sla-policy'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/admin/sla-policy');
      if (!res.ok) throw new Error('Failed to load SLA policy');
      return res.json();
    },
  });

  const slaTargets = useMemo(() => slaPolicyToTargetMap(slaPolicy), [slaPolicy]);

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
        `Watchdog Sweep: ${summary.escalatedCount} escalated, ${summary.verificationRemindedCount} reminded, ${summary.verificationAutoClosedCount} auto-closed.`
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const counts = useMemo(
    () => ({
      unassigned: issuesPage?.counts?.unassigned ?? 0,
      breached: issuesPage?.counts?.breached ?? 0,
      critical: issuesPage?.counts?.critical ?? 0,
      active: issuesPage?.counts?.active ?? 0,
    }),
    [issuesPage]
  );

  const filteredIssues = issues;
  const paginationMeta = issuesPage?.meta ?? {
    total: filteredIssues.length,
    page: currentPage,
    limit: PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(filteredIssues.length / PAGE_SIZE)),
  };
  const paginatedIssues = {
    items: filteredIssues,
    total: paginationMeta.total,
    page: paginationMeta.page,
    totalPages: Math.max(1, paginationMeta.totalPages || 1),
  };

  const handleExportCsv = async () => {
    if (isExportingCsv) return;
    setIsExportingCsv(true);
    try {
      const allMatching = await fetchAllIssues<Issue>({
        ...serverQueryParams,
        limit: 100,
      });
      exportIssuesCsv(`admin-${activeTab}-triage`, allMatching);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export CSV');
    } finally {
      setIsExportingCsv(false);
    }
  };

  const isLoading = isIssuesLoading || isDeptsLoading;

  const tabs: Array<{ key: QueueTab; label: string; count?: number; alert?: boolean }> = [
    { key: 'unassigned', label: 'Unassigned', count: counts.unassigned },
    {
      key: 'breached',
      label: 'SLA Breached',
      count: counts.breached,
      alert: counts.breached > 0,
    },
    { key: 'critical', label: 'Critical', count: counts.critical },
    { key: 'active', label: 'All Active', count: counts.active },
    { key: 'rules', label: 'Auto-Routing Rules' },
    { key: 'sla-policy', label: 'SLA Policy & Watchdog' },
  ];

  const isConfigTab = activeTab === 'rules' || activeTab === 'sla-policy';

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar title="Routing & SLA" subtitle="Auto-routing rules, triage queue, and SLA escalation" />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Dispatch &amp; Governance
            </p>
            <PageHeaderHeading className="mt-1">Routing &amp; SLA Escalation</PageHeaderHeading>
            <PageHeaderDescription>
              Configure automatic Category-to-Department routing, clear manual intake, and escalate overdue SLA breaches.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            {counts.unassigned > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={autoRouteMutation.isPending}
                onClick={() => autoRouteMutation.mutate()}
                className="h-9 gap-1.5"
              >
                {autoRouteMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                )}
                Auto-Route Matching ({counts.unassigned})
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sweepMutation.isPending}
              onClick={() => sweepMutation.mutate()}
              className="h-9 gap-1.5"
            >
              {sweepMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              )}
              Run SLA Sweep{counts.breached > 0 ? ` (${counts.breached})` : ''}
            </Button>
            {!isConfigTab && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLoading || isExportingCsv || paginationMeta.total === 0}
                onClick={handleExportCsv}
                className="h-9 gap-1.5"
              >
                {isExportingCsv ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Export CSV
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchIssues()}
              disabled={isFetching}
              className="h-9"
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </PageHeaderActions>
        </PageHeader>

        {/* Triage Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-xs">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setCurrentPage(1);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
                  activeTab === tab.key
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                )}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[12px] font-semibold tabular-nums leading-none',
                      activeTab === tab.key
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : tab.alert
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-secondary text-muted-foreground'
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {!isConfigTab && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Filter ticket, title, location..."
                aria-label="Filter assignment queue"
                className="h-9 pl-8 text-[13px]"
              />
            </div>
          )}
        </div>

        {activeTab === 'rules' ? (
          <CategoryRoutingRulesPanel />
        ) : activeTab === 'sla-policy' ? (
          <SlaPolicyPanel />
        ) : isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : filteredIssues.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="Queue is clear"
            description={
              activeTab === 'unassigned'
                ? 'All active reports have been routed to an operational department.'
                : activeTab === 'breached'
                ? 'Zero active tickets are currently breaching their SLA targets.'
                : 'No active reports match the current filter.'
            }
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetchIssues()}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Refresh Queue
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            <AdminBulkTriageBar
              selectedCount={selectedIds.size}
              departments={departments}
              isSubmitting={isBulkPending}
              onBulkRoute={handleBulkRoute}
              onBulkUnassign={handleBulkUnassign}
              onBulkPriority={handleBulkPriority}
              onBulkStatus={handleBulkStatus}
              onClearSelection={clearSelection}
            />
            <div className="overflow-hidden rounded-lg border border-border bg-card shadow-[inset_0_1px_0_var(--specular-edge)]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead className="border-b border-border bg-muted/40">
                    <tr>
                      <th className="w-10 py-3 pl-4 pr-1">
                        <input
                          type="checkbox"
                          checked={
                            paginatedIssues.items.length > 0 &&
                            paginatedIssues.items.every((issue) => selectedIds.has(issue.id))
                          }
                          onChange={(e) =>
                            toggleSelectAll(
                              paginatedIssues.items.map((issue) => issue.id),
                              e.target.checked
                            )
                          }
                          aria-label="Select all visible issues"
                          className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                        />
                      </th>
                      <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                        Issue
                      </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      Priority &amp; Status
                    </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      Age / SLA
                    </th>
                    <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      Department Assignment
                    </th>
                    <th className="px-4 py-3 text-right text-[12px] font-semibold uppercase tracking-wider text-secondary-foreground">
                      SLA Escalation
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {paginatedIssues.items.map((issue) => {
                    const currentSelected = selectedDepts[issue.id] ?? issue.assignedDepartmentId ?? '';
                    const isPendingMutation =
                      assignMutation.isPending && assignMutation.variables?.issueId === issue.id;
                    const isEscalating =
                      escalateMutation.isPending && escalateMutation.variables === issue.id;
                    const sla = getSlaInfo(
                      {
                        status: issue.status,
                        priority: issue.priority,
                        createdAt: issue.createdAt,
                        updatedAt: issue.updatedAt,
                      },
                      slaTargets
                    );
                    const ticketId = formatIssueTicketId(issue.id, issue.category);
                    const hasChanged =
                      Boolean(currentSelected) && currentSelected !== (issue.assignedDepartmentId ?? '');
                    const escalationCount = issue.escalationCount ?? 0;

                    return (
                      <tr
                        key={issue.id}
                        className={cn(
                          'transition-colors',
                          selectedIds.has(issue.id)
                            ? 'bg-[var(--accent-signal-soft)]/50 hover:bg-[var(--accent-signal-soft)]'
                            : 'hover:bg-[var(--surface-hover)]'
                        )}
                      >
                        <td className="py-3.5 pl-4 pr-1 align-middle">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(issue.id)}
                            onChange={() => toggleSelect(issue.id)}
                            aria-label={`Select ${issue.title}`}
                            className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-start gap-3">
                            <CategoryIconBadge category={issue.category} size="sm" className="mt-0.5" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[12px] text-muted-foreground">
                                  {ticketId}
                                </span>
                                <Link
                                  href={`/admin/issues/${issue.id}`}
                                  className="text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline"
                                >
                                  {issue.title}
                                </Link>
                              </div>
                              <p className="mt-1 flex items-center gap-1 text-[12px] text-muted-foreground">
                                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>{issue.location}</span>
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <PriorityBadge priority={issue.priority} />
                            <StatusBadge status={issue.status} className="text-[12px]" />
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="space-y-0.5 text-[12px] tabular-nums">
                            <p className="font-medium text-foreground">
                              {formatRelativeTime(issue.createdAt)}
                            </p>
                            {sla.state === 'overdue' ? (
                              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-destructive">
                                <Clock className="h-3 w-3" />
                                Overdue ({sla.dueLabel})
                              </span>
                            ) : (
                              <span className="text-[12px] text-muted-foreground">
                                {sla.targetLabel} SLA
                              </span>
                            )}
                            {escalationCount > 0 && (
                              <p className="text-[12px] font-semibold text-amber-700 dark:text-amber-300">
                                Escalated {escalationCount}×{' '}
                                {issue.escalatedAt ? `(${formatRelativeTime(issue.escalatedAt)})` : ''}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <Select
                              value={currentSelected || undefined}
                              onValueChange={(value) =>
                                setSelectedDepts((prev) => ({ ...prev, [issue.id]: value ?? '' }))
                              }
                            >
                              <SelectTrigger
                                className="h-8 w-44 bg-card text-[13px]"
                                aria-label={`Select department for ${issue.title}`}
                              >
                                <SelectValue placeholder="Select team..." />
                              </SelectTrigger>
                              <SelectContent>
                                {departments.map((dept) => (
                                  <SelectItem key={dept.id} value={dept.id}>
                                    {dept.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              disabled={!hasChanged || isPendingMutation}
                              onClick={() => handleAssign(issue.id)}
                              className="h-8 px-3 text-[12px] font-semibold"
                            >
                              {isPendingMutation && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                              {issue.assignedDepartmentId ? 'Reassign' : 'Assign'}
                            </Button>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <Button
                            type="button"
                            size="sm"
                            variant={sla.state === 'overdue' ? 'default' : 'outline'}
                            disabled={isEscalating}
                            onClick={() => escalateMutation.mutate(issue.id)}
                            className="h-8 gap-1.5 text-[12px]"
                          >
                            {isEscalating ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <BellRing className="h-3.5 w-3.5" />
                            )}
                            Escalate
                          </Button>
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
            />
          </div>
        )}
      </PageContainer>
    </div>
  );
}

export default function AssignmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <PageTopbar title="Routing & SLA" />
          <PageContainer>
            <TableSkeleton rows={6} columns={5} />
          </PageContainer>
        </div>
      }
    >
      <AssignmentsContent />
    </Suspense>
  );
}
