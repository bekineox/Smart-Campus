'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ShieldAlert, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader, PageHeaderHeading, PageHeaderDescription, PageHeaderActions } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
import { useToast } from '@/components/providers/toast-provider';

type Issue = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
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

export default function AssignmentsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [selectedDepts, setSelectedDepts] = useState<Record<string, string>>({});

  const {
    data: issues = [],
    isLoading: isIssuesLoading,
    refetch: refetchIssues,
    isFetching,
  } = useQuery<Issue[]>({
    queryKey: ['admin-issues-assignments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/issues', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch issues');
      const { data } = await res.json();
      return data;
    },
  });

  const { data: departments = [], isLoading: isDeptsLoading } = useQuery<Department[]>({
    queryKey: ['admin-departments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments', {
        credentials: 'include',
      });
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
        credentials: 'include',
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
      toast.success('Issue assigned to department successfully.');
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

  const handleDeptChange = (issueId: string, deptId: string) => {
    setSelectedDepts((prev) => ({ ...prev, [issueId]: deptId }));
  };

  const unassignedIssues = issues.filter(
    (issue) => !issue.assignedDepartmentId && issue.status !== 'RESOLVED' && issue.status !== 'REJECTED'
  );

  const priorityWeight: Record<string, number> = {
    CRITICAL: 4,
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  };

  const sortedIssues = [...unassignedIssues].sort((a, b) => {
    const weightA = priorityWeight[a.priority] || 0;
    const weightB = priorityWeight[b.priority] || 0;
    if (weightA !== weightB) {
      return weightB - weightA;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const isLoading = isIssuesLoading || isDeptsLoading;

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>Assign Issues</PageHeaderHeading>
            <PageHeaderDescription>
              Route unassigned campus reports to specialized operational departments.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchIssues()}
              disabled={isFetching}
              className="flex items-center gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Reload
            </Button>
          </PageHeaderActions>
        </PageHeader>

        {isLoading ? (
          <CardSkeletonList count={6} />
        ) : sortedIssues.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No issues require assignment"
            description="All current campus issues are assigned or resolved."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sortedIssues.map((issue) => {
              const currentSelected = selectedDepts[issue.id] || issue.assignedDepartmentId || '';
              const isPendingMutation =
                assignMutation.isPending && assignMutation.variables?.issueId === issue.id;

              return (
                <Card
                  key={issue.id}
                  className="flex flex-col justify-between overflow-hidden border-border pt-0 transition-all duration-300 hover:shadow-md"
                >
                  <div
                    className={`h-1.5 w-full ${
                      issue.priority === 'CRITICAL'
                        ? 'bg-[#E11D48]'
                        : issue.priority === 'HIGH'
                          ? 'bg-[#D97706]'
                          : issue.priority === 'MEDIUM'
                            ? 'bg-[#1D63DC]'
                            : 'bg-[#16A34A]'
                    }`}
                  />

                  <CardHeader className="space-y-2 pt-4">
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          issue.priority === 'CRITICAL'
                            ? 'border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                            : issue.priority === 'HIGH'
                              ? 'border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              : issue.priority === 'MEDIUM'
                                ? 'border-primary/20 bg-primary/10 text-primary'
                                : 'border-[var(--color-status-resolved-fg)]/20 bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)]'
                        }`}
                      >
                        {issue.priority}
                      </span>
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {new Date(issue.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <CardTitle className="line-clamp-1 text-base font-bold text-foreground">
                      {issue.title}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                      {issue.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-0">
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary/50 p-2.5 text-[12px] font-semibold text-muted-foreground">
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-muted-foreground/70">
                          Category
                        </span>
                        <span className="font-bold text-foreground">{issue.category}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-muted-foreground/70">
                          Location
                        </span>
                        <span className="block truncate font-bold text-foreground" title={issue.location}>
                          {issue.location}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-border/60 pt-3">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Assign Department
                      </span>
                      <div className="flex flex-col gap-2">
                        <Select
                          value={currentSelected || undefined}
                          onValueChange={(value) => handleDeptChange(issue.id, value ?? '')}
                        >
                          <SelectTrigger className="h-9 w-full bg-card text-[13px]" aria-label={`Select department for ${issue.title}`}>
                            <SelectValue placeholder="Select Department" />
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
                          disabled={
                            !selectedDepts[issue.id] ||
                            selectedDepts[issue.id] === issue.assignedDepartmentId ||
                            isPendingMutation
                          }
                          onClick={() => handleAssign(issue.id)}
                          className="h-9 w-full text-[12px] font-semibold"
                        >
                          {isPendingMutation && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                          Assign to Department
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </PageContainer>
    </div>
  );
}
