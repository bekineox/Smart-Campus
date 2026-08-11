'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { ImpactLevelBadge } from '@/components/issues/impact-indicator';
import Topbar from '@/components/layout/topbar';
import { useAuthToken } from '@/lib/use-auth-token';
import type { ImpactLevel } from '@/shared';
import { useIssueFilters } from '@/hooks/use-issue-filters';
import { IssueFilterBar } from '@/components/issues/issue-filter-bar';

type Issue = {
  id: string;
  title: string;
  status: 'REPORTED' | 'ASSIGNED' | 'IN_PROGRESS' | 'VERIFICATION' | 'RESOLVED' | 'REJECTED';
  location: string;
  category: string;
  affectedStudentsCount: number;
  impactLevel: ImpactLevel;
  assignedStaffId: string | null;
  createdAt: string;
  updatedAt: string;
};

const STATUS_CONFIG: Record<Issue['status'], { label: string; color: string }> = {
  REPORTED: { label: 'Reported', color: 'bg-blue-500/20 text-blue-700' },
  ASSIGNED: { label: 'Assigned', color: 'bg-purple-500/20 text-purple-700' },
  IN_PROGRESS: { label: 'In Progress', color: 'bg-amber-500/20 text-amber-700' },
  VERIFICATION: { label: 'Verification', color: 'bg-teal-500/20 text-teal-700' },
  RESOLVED: { label: 'Resolved', color: 'bg-emerald-500/20 text-emerald-700' },
  REJECTED: { label: 'Rejected', color: 'bg-red-500/20 text-red-700' },
};

function DepartmentIssuesContent() {
  const router = useRouter();
  const token = useAuthToken();

  useEffect(() => {
    if (token === null) router.push('/login');
  }, [router, token]);

  const { data: allIssues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ['department-all-issues', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch issues');
      const json = await response.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  const { filterParams, sortParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } = useIssueFilters(allIssues);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (!token) return null;

  return (
    <>
      <Topbar title="Assigned Issues" subtitle="Manage and prioritize issues assigned to your department." />
      <div className="space-y-6 p-8">

        <IssueFilterBar 
          filterParams={filterParams}
          sortParams={sortParams}
          hasActiveFilters={hasActiveFilters}
          updateFilters={updateFilters}
          clearFilters={clearFilters}
          showAssignmentFilter={true}
          showSortFilter={true}
        />

        <div className="flex justify-end text-[12px] font-semibold text-muted-foreground">
          {filteredIssues.length} issue{filteredIssues.length !== 1 ? 's' : ''}
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading issues...
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-secondary/30 p-10 text-center">
            <p className="font-semibold text-foreground">No issues found</p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {hasActiveFilters ? 'Try adjusting your search or filter' : 'No assigned issues yet'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
            <table className="w-full text-left">
              <thead className="border-b border-border bg-secondary/20">
                <tr>
                  <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                    Title
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                    Status
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                    Impact
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                    Affected Students
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                    Assigned Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredIssues.map((issue) => {
                  const statusConfig = STATUS_CONFIG[issue.status] || { label: issue.status, color: 'bg-gray-500/20 text-gray-700' };
                  return (
                    <tr
                      key={issue.id}
                      onClick={() => router.push(`/department/issues/${issue.id}`)}
                      className="cursor-pointer transition-colors hover:bg-secondary/30"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <p className="max-w-xs truncate text-[13px] font-semibold text-foreground">
                            {issue.title}
                          </p>
                          {!issue.assignedStaffId && (
                            <span className="inline-flex items-center rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 border border-amber-500/20">
                              UNASSIGNED
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-muted-foreground mt-0.5">{issue.location}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusConfig.color}`}
                        >
                          {statusConfig.label}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <ImpactLevelBadge impactLevel={issue.impactLevel} />
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center rounded-lg bg-primary/10 px-2.5 py-1 text-[12px] font-semibold text-primary">
                          {issue.affectedStudentsCount}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[12px] text-muted-foreground whitespace-nowrap">
                        {formatDate(issue.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default function DepartmentIssuesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading filter context...</div>}>
      <DepartmentIssuesContent />
    </Suspense>
  );
}
