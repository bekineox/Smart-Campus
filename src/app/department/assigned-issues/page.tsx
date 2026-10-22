'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { IssueCard } from '@/features/issues/components/issue-card';
import Topbar from '@/components/layout/topbar';
import { useAuthToken } from '@/lib/use-auth-token';
import type { ImpactLevel } from '@/shared';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';

import { IssueLike } from '@/lib/design-system';

type Issue = IssueLike & {
  id: string;
  title: string;
  status: string;
  location: string;
  category: string;
  affectedStudentsCount: number;
  supportVotesCount: number;
  impactLevel: ImpactLevel;
  assignedDepartment?: { name?: string } | null;
};

function DepartmentAssignedIssuesContent() {
  const router = useRouter();
  const token = useAuthToken();

  useEffect(() => {
    if (token === null) router.push('/login');
  }, [router, token]);

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
    enabled: !!token,
  });

  const isManager = userProfile?.isManager ?? false;

  const { data: issues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ['department-issues', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch issues');
      const { data } = await response.json();
      return data;
    },
    enabled: !!token,
  });

  const { filterParams, sortParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } = useIssueFilters(issues);

  // By default, Assigned Issues shouldn't show RESOLVED or REJECTED unless explicitly filtered for it?
  // Let's rely on useIssueFilters. If they don't provide a status filter, we should probably default to 'ACTIVE'.
  // However, useIssueFilters takes default status from URL.
  // Let's just filter out resolved/rejected if no specific status is selected to match original behavior, or rely on active queue filter.
  // Actually, we can just use filteredIssues and add a manual active check if no status filter is active.
  const displayIssues = filterParams.status
    ? filteredIssues
    : filteredIssues.filter((issue) => issue.status !== 'RESOLVED' && issue.status !== 'REJECTED');

  if (!token) return null;

  return (
    <>
      <Topbar 
        title={isManager ? 'Assigned Issues' : 'My Tasks'} 
        subtitle={isManager ? 'Prioritize work using real-time student impact data.' : 'Tasks assigned to you that need resolution.'} 
      />
      <div className="space-y-6 p-8">

        <IssueFilterBar
          filterParams={filterParams}
          sortParams={sortParams}
          hasActiveFilters={hasActiveFilters}
          updateFilters={updateFilters}
          clearFilters={clearFilters}
          showAssignmentFilter={false}
          showSortFilter={true}
        />

        <div className="flex justify-end text-[12px] font-semibold text-muted-foreground">
          {displayIssues.length} active issue{displayIssues.length !== 1 ? 's' : ''}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading assigned issues...
          </div>
        ) : displayIssues.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-secondary/30 p-10 text-center">
            <p className="font-semibold text-foreground">No active assigned issues</p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {hasActiveFilters ? 'Try adjusting your search or filter' : 'No active assigned issues found'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayIssues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                onClick={() => router.push(`/department/issues/${issue.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function DepartmentAssignedIssuesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading...</div>}>
      <DepartmentAssignedIssuesContent />
    </Suspense>
  );
}
