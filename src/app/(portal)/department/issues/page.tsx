'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Suspense } from 'react';
import { FileSearch } from 'lucide-react';
import { IssueCard } from '@/features/issues/components/issue-card';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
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

  const { data: allIssues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ['department-all-issues'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues', {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch issues');
      const { data } = await response.json();
      return data;
    },
  });

  const { filterParams, sortParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } =
    useIssueFilters(allIssues);

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>Department Issues</PageHeaderHeading>
            <PageHeaderDescription>
              Manage and prioritize issues assigned to your department.
            </PageHeaderDescription>
          </div>
        </PageHeader>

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

        {isLoading ? (
          <CardSkeletonList count={6} />
        ) : filteredIssues.length === 0 ? (
          <EmptyState
            icon={FileSearch}
            title="No issues found"
            description={
              hasActiveFilters
                ? 'Try adjusting your search or filter criteria.'
                : 'No issues are currently assigned to your department.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredIssues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                onClick={() => router.push(`/department/issues/${issue.id}`)}
              />
            ))}
          </div>
        )}
      </PageContainer>
    </div>
  );
}

export default function DepartmentIssuesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <Topbar />
          <PageContainer>
            <CardSkeletonList count={6} />
          </PageContainer>
        </div>
      }
    >
      <DepartmentIssuesContent />
    </Suspense>
  );
}
