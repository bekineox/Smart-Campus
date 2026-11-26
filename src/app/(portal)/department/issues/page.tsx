'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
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
} from '@/features/issues/components/department-queue-view';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';

function DepartmentIssuesContent() {
  const [viewMode, setViewMode] = useState<QueueViewMode>('table');

  const { data: allIssues = [], isLoading } = useQuery<QueueIssueItem[]>({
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
              Triage incoming issues, monitor SLA targets, and inspect technician assignments.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <QueueViewToggle value={viewMode} onChange={setViewMode} />
          </PageHeaderActions>
        </PageHeader>

        <IssueFilterBar
          filterParams={filterParams}
          sortParams={sortParams}
          hasActiveFilters={hasActiveFilters}
          updateFilters={updateFilters}
          clearFilters={clearFilters}
          showAssignmentFilter={true}
        />

        <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
          <span>
            Showing{' '}
            <span className="font-semibold text-foreground tabular-nums">
              {filteredIssues.length}
            </span>{' '}
            issue{filteredIssues.length !== 1 ? 's' : ''}
          </span>
        </div>

        <DepartmentQueueView
          issues={filteredIssues}
          viewMode={viewMode}
          isLoading={isLoading}
          getHref={(id) => `/department/issues/${id}`}
          emptyTitle={hasActiveFilters ? 'No matching issues found' : 'No department issues found'}
          emptyDescription={
            hasActiveFilters
              ? 'No issues match your current search or filter criteria.'
              : 'There are currently no issues assigned to your department.'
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
          <Topbar />
          <PageContainer>
            <TableSkeleton rows={6} columns={6} />
          </PageContainer>
        </div>
      }
    >
      <DepartmentIssuesContent />
    </Suspense>
  );
}
