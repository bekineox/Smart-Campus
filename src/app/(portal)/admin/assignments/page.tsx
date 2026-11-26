'use client';

import Link from 'next/link';
import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Clock, Loader2, MapPin, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import { getSlaInfo } from '@/features/issues/utils/sla';
import { formatIssueTicketId, type IssueStatus } from '@/lib/design-system';
import { cn, formatRelativeTime } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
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
  createdAt: string;
};

type Department = {
  id: string;
  name: string;
  isOperational?: boolean;
};

type QueueTab = 'unassigned' | 'critical' | 'active';

const PRIORITY_WEIGHT: Record<string, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export default function AssignmentsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [selectedDepts, setSelectedDepts] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<QueueTab>('unassigned');
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: issues = [],
    isLoading: isIssuesLoading,
    refetch: refetchIssues,
    isFetching,
  } = useQuery<Issue[]>({
    queryKey: ['admin-issues-assignments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/issues');
      if (!res.ok) throw new Error('Failed to fetch issues');
      const { data } = await res.json();
      return data;
    },
  });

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

  const handleAssign = (issueId: string) => {
    const deptId = selectedDepts[issueId];
    if (!deptId) return;
    assignMutation.mutate({ issueId, departmentId: deptId });
  };

  const activeIssues = useMemo(
    () => issues.filter((i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED'),
    [issues]
  );

  const counts = useMemo(
    () => ({
      unassigned: activeIssues.filter((i) => !i.assignedDepartmentId).length,
      critical: activeIssues.filter((i) => i.priority === 'CRITICAL').length,
      active: activeIssues.length,
    }),
    [activeIssues]
  );

  const filteredIssues = useMemo(() => {
    let base = activeIssues;
    if (activeTab === 'unassigned') {
      base = activeIssues.filter((i) => !i.assignedDepartmentId);
    } else if (activeTab === 'critical') {
      base = activeIssues.filter((i) => i.priority === 'CRITICAL');
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.location.toLowerCase().includes(q) ||
          formatIssueTicketId(i.id, i.category).toLowerCase().includes(q)
      );
    }

    return [...base].sort((a, b) => {
      const wDiff = (PRIORITY_WEIGHT[b.priority] ?? 0) - (PRIORITY_WEIGHT[a.priority] ?? 0);
      if (wDiff !== 0) return wDiff;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }, [activeIssues, activeTab, searchQuery]);

  const isLoading = isIssuesLoading || isDeptsLoading;

  const tabs: Array<{ key: QueueTab; label: string; count: number }> = [
    { key: 'unassigned', label: 'Unassigned', count: counts.unassigned },
    { key: 'critical', label: 'Critical', count: counts.critical },
    { key: 'active', label: 'All Active', count: counts.active },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Dispatch & Routing
            </p>
            <PageHeaderHeading className="mt-1">Issue Triage Queue</PageHeaderHeading>
            <PageHeaderDescription>
              Route incoming and active campus reports to specialized operational departments.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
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
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                  activeTab === tab.key
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums leading-none',
                    activeTab === tab.key
                      ? 'bg-white/20 text-white'
                      : 'bg-secondary text-muted-foreground'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter ticket, title, location..."
              aria-label="Filter assignment queue"
              className="h-9 pl-8 text-[13px]"
            />
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : filteredIssues.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="Queue is clear"
            description={
              activeTab === 'unassigned'
                ? 'All active reports have been routed to an operational department.'
                : 'No active reports match the current filter.'
            }
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-border bg-secondary/40">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Issue
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Priority & Status
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Age / SLA
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Department Assignment
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredIssues.map((issue) => {
                    const currentSelected = selectedDepts[issue.id] ?? issue.assignedDepartmentId ?? '';
                    const isPendingMutation =
                      assignMutation.isPending && assignMutation.variables?.issueId === issue.id;
                    const sla = getSlaInfo({
                      status: issue.status,
                      priority: issue.priority,
                      createdAt: issue.createdAt,
                    });
                    const ticketId = formatIssueTicketId(issue.id, issue.category);
                    const hasChanged =
                      Boolean(currentSelected) && currentSelected !== (issue.assignedDepartmentId ?? '');

                    return (
                      <tr key={issue.id} className="transition-colors hover:bg-secondary/25">
                        <td className="px-4 py-3.5">
                          <div className="flex items-start gap-3">
                            <CategoryIconBadge category={issue.category} size="sm" className="mt-0.5" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] text-muted-foreground">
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
                            <StatusBadge status={issue.status} className="text-[10px]" />
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="space-y-0.5 text-[12px] tabular-nums">
                            <p className="font-medium text-foreground">
                              {formatRelativeTime(issue.createdAt)}
                            </p>
                            {sla.state === 'overdue' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-destructive">
                                <Clock className="h-3 w-3" />
                                Overdue
                              </span>
                            ) : (
                              <span className="text-[11px] text-muted-foreground">
                                {sla.targetLabel} SLA
                              </span>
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
                                className="h-8 w-44 bg-background text-[12.5px]"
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
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </PageContainer>
    </div>
  );
}
