'use client';

import { fetchWithAuth } from '@/lib/api';
import React, { Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { IssueCard } from '@/features/issues/components/issue-card';
import Topbar from '@/components/layout/topbar';
import { IssueLike } from '@/lib/design-system';
import { Card, CardContent } from '@/components/ui/card';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { LoadingState } from '@/components/ui/feedback/loading-state';
import { ErrorState } from '@/components/ui/feedback/error-state';
import { FileSearch } from 'lucide-react';

async function fetchIssues(): Promise<IssueLike[]> {
  const token = localStorage.getItem('token');
  const res = await fetchWithAuth('/api/issues', {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch issues');
  }
  const { data } = await res.json();
  return data;
}

function IssuesPageContent() {
  const router = useRouter();

  const {
    data: issues,
    isLoading,
    isError,
    error,
  } = useQuery<IssueLike[], Error>({
    queryKey: ['adminIssues'],
    queryFn: fetchIssues,
  });

  const { filterParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } = useIssueFilters(issues);

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="All Issues" subtitle="Manage and assign all campus issues." />
      <div className="mx-auto max-w-7xl p-6 lg:p-8 space-y-8">
        <PageHeader>
          <div>
            <PageHeaderHeading>All Issues</PageHeaderHeading>
            <PageHeaderDescription>Manage and assign all campus issues.</PageHeaderDescription>
          </div>
        </PageHeader>

        <IssueFilterBar 
          filterParams={filterParams}
          hasActiveFilters={hasActiveFilters}
          updateFilters={updateFilters}
          clearFilters={clearFilters}
        />

        {isLoading && (
          <LoadingState message="Loading issues..." />
        )}

        {isError && (
          <ErrorState description={error?.message} />
        )}

        {!isLoading && !isError && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredIssues && filteredIssues.length > 0 ? (
              filteredIssues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} onClick={() => router.push(`/admin/issues/${issue.id}`)} />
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
      </div>
    </div>
  );
}

export default function AdminAllIssuesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading filter context...</div>}>
      <IssuesPageContent />
    </Suspense>
  );
}
