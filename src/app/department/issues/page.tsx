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
  status: 'REPORTED' | 'ASSIGNED' | 'IN_PROGRESS' | 'VERIFICATION' | 'RESOLVED' | 'REJECTED';
  location: string;
  category: string;
  affectedStudentsCount: number;
  impactLevel: ImpactLevel;
  assignedStaffId: string | null;
  createdAt: string;
  updatedAt: string;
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
      const { data } = await response.json();
      return data;
    },
    enabled: !!token,
  });

  const { filterParams, sortParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } = useIssueFilters(allIssues);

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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredIssues.map((issue) => (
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

export default function DepartmentIssuesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading filter context...</div>}>
      <DepartmentIssuesContent />
    </Suspense>
  );
}
