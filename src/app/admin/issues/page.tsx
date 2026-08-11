'use client';

import { fetchWithAuth } from '@/lib/api';
import React, { Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { IssueCard } from '@/components/issues/issue-card';
import Topbar from '@/components/layout/topbar';
import { IssueLike } from '@/lib/design-system';
import { Card, CardContent } from '@/components/ui/card';
import { useIssueFilters } from '@/hooks/use-issue-filters';
import { IssueFilterBar } from '@/components/issues/issue-filter-bar';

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
  const json = await res.json();
      return json.data ?? json;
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
    <>
      <Topbar title="All Issues" subtitle="Manage and assign all campus issues." />
      <div className="p-8 space-y-6">

        <IssueFilterBar 
          filterParams={filterParams}
          hasActiveFilters={hasActiveFilters}
          updateFilters={updateFilters}
          clearFilters={clearFilters}
        />

        {isLoading && (
          <div className="text-center text-muted-foreground">Loading issues...</div>
        )}

        {isError && (
          <div className="text-center text-destructive">Error: {error?.message}</div>
        )}

        {!isLoading && !isError && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredIssues && filteredIssues.length > 0 ? (
              filteredIssues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} onClick={() => router.push(`/admin/issues/${issue.id}`)} />
              ))
            ) : (
              <Card className="col-span-full py-10 text-center text-muted-foreground">
                <CardContent>No issues found matching your criteria.</CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default function AdminAllIssuesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading filter context...</div>}>
      <IssuesPageContent />
    </Suspense>
  );
}
