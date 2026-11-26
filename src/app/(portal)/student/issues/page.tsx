'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo } from 'react';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader, PageHeaderHeading, PageHeaderDescription, PageHeaderActions } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
import { Button } from '@/components/ui/button';
import { AlertTriangle, PlusCircle } from 'lucide-react';
import { IssueCard } from '@/features/issues/components/issue-card';
import type { IssueLike } from '@/lib/design-system';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';

function AllIssuesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const votedOnly = searchParams.get('voted') === 'true';

  const upvoteMutation = useMutation({
    mutationFn: async (issueId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to toggle upvote');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const { data: issues = [], isLoading } = useQuery<IssueLike[]>({
    queryKey: ['issues'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues', {
        credentials: 'include',
      });
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          router.push('/login');
        }
        throw new Error('Failed to fetch issues');
      }
      const { data } = await response.json();
      return data;
    },
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
  });

  const userId = profile?.id;

  const buildings = useMemo(() => {
    return Array.from(
      new Set(
        issues
          ?.map((issue: IssueLike) => issue.location.split(',')[0].trim())
          .filter(Boolean) || []
      )
    ) as string[];
  }, [issues]);

  const { filterParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } =
    useIssueFilters(issues);

  const finalFilteredIssues = useMemo(() => {
    let result = filteredIssues;
    if (votedOnly && userId) {
      result = result.filter((issue: IssueLike & { upvotes?: { userId: string }[] }) =>
        issue.upvotes?.some((u: { userId: string }) => u.userId === userId)
      );
    }
    return result;
  }, [filteredIssues, votedOnly, userId]);

  const pageTitle = votedOnly
    ? 'Issues You Supported'
    : filterParams.status === 'ACTIVE'
      ? 'Open Campus Issues'
      : filterParams.status === 'RESOLVED'
        ? 'Resolved Issues'
        : 'Campus Issues';

  const pageSubtitle = votedOnly
    ? 'Issues you have upvoted across campus.'
    : 'Browse, vote, and track all reported campus maintenance requests.';

  return (
    <div className="min-h-screen bg-background">
      <Topbar title={pageTitle} subtitle={pageSubtitle} />

      <PageContainer size="narrow">
        <PageHeader>
          <div>
            <PageHeaderHeading>{pageTitle}</PageHeaderHeading>
            <PageHeaderDescription>{pageSubtitle}</PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button onClick={() => router.push('/student/report-issue')}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Report Issue
            </Button>
          </PageHeaderActions>
        </PageHeader>

        <IssueFilterBar
          filterParams={filterParams}
          hasActiveFilters={hasActiveFilters || votedOnly}
          updateFilters={updateFilters}
          clearFilters={() => {
            if (votedOnly) {
              const params = new URLSearchParams(searchParams.toString());
              params.delete('voted');
              router.push(`/student/issues?${params.toString()}`);
            }
            clearFilters();
          }}
          buildings={buildings}
        />

        {isLoading ? (
          <CardSkeletonList count={4} columns="grid-cols-1" />
        ) : !finalFilteredIssues || finalFilteredIssues.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No matching issues"
            description="No issues found matching your selected search query or filters."
          />
        ) : (
          <div className="space-y-3">
            {finalFilteredIssues.map((issue: IssueLike) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                compact
                onClick={() => router.push(`/student/issues/${issue.id}`)}
                onUpvote={(e) => {
                  e.stopPropagation();
                  upvoteMutation.mutate(issue.id);
                }}
                hasUpvoted={issue.hasUpvoted}
              />
            ))}
          </div>
        )}
      </PageContainer>
    </div>
  );
}

export default function AllIssuesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <Topbar />
          <PageContainer size="narrow">
            <CardSkeletonList count={4} columns="grid-cols-1" />
          </PageContainer>
        </div>
      }
    >
      <AllIssuesPageContent />
    </Suspense>
  );
}
