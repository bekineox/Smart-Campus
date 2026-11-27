'use client';

import { fetchWithAuth } from '@/lib/api';
import React, { Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { IssueCard } from '@/features/issues/components/issue-card';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { IssueLike } from '@/lib/design-system';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';
import { exportIssuesCsv } from '@/features/issues/utils/export-issues-csv';
import { Button } from '@/components/ui/button';
import { PageHeader, PageHeaderActions, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
import { ErrorState } from '@/components/ui/feedback/error-state';
import { Download, FileSearch } from 'lucide-react';

async function fetchIssues(): Promise<IssueLike[]> {
  const res = await fetchWithAuth('/api/issues', {
    credentials: 'include',
  });

  if (!res.ok) {
    throw new Error('Failed to fetch issues');
  }
  const { data } = await res.json();
  return data;
}

function IssuesPageContent() {
  const {
    data: issues,
    isLoading,
    isError,
    error,
  } = useQuery<IssueLike[], Error>({
    queryKey: ['adminIssues'],
    queryFn: fetchIssues,
  });

  const { filterParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } =
    useIssueFilters(issues);

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>All Issues</PageHeaderHeading>
            <PageHeaderDescription>Manage and assign all campus issues.</PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              disabled={isLoading || isError || !filteredIssues?.length}
              onClick={() => exportIssuesCsv('campus-issues', filteredIssues ?? [])}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </PageHeaderActions>
        </PageHeader>

        <IssueFilterBar
          filterParams={filterParams}
          hasActiveFilters={hasActiveFilters}
          updateFilters={updateFilters}
          clearFilters={clearFilters}
        />

        {isLoading && <CardSkeletonList count={6} />}

        {isError && <ErrorState description={error?.message} />}

        {!isLoading && !isError && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredIssues && filteredIssues.length > 0 ? (
              filteredIssues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} href={`/admin/issues/${issue.id}`} />
              ))
            ) : (
              <div className="col-span-full">
                <EmptyState
                  icon={FileSearch}
                  title="No issues found"
                  description="No issues match your current filters. Try clearing them to see all issues."
                />
              </div>
            )}
          </div>
        )}
      </PageContainer>
    </div>
  );
}

export default function AdminAllIssuesPage() {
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
      <IssuesPageContent />
    </Suspense>
  );
}
