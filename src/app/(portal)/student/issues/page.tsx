'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense, useMemo } from 'react';
import Topbar from '@/components/layout/topbar';
import {
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { IssueCard } from '@/features/issues/components/issue-card';
import type { IssueLike } from '@/lib/design-system';
import { useIssueFilters } from '@/features/issues/hooks/use-issue-filters';
import { IssueFilterBar } from '@/features/issues/components/issue-filter-bar';

function AllIssuesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

  const votedOnly = searchParams.get('voted') === 'true';

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  const upvoteMutation = useMutation({
    mutationFn: async (issueId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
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
        headers: { Authorization: `Bearer ${token}` },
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
    enabled: !!token,
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
    enabled: !!token,
  });

  const userId = profile?.id;

  const buildings = useMemo(() => {
    return Array.from(
      new Set(
        issues
          ?.map((issue: IssueLike) => {
            const firstPart = issue.location.split(',')[0].trim();
            return firstPart;
          })
          .filter(Boolean) || []
      )
    ) as string[];
  }, [issues]);

  const { filterParams, hasActiveFilters, updateFilters, clearFilters, filteredIssues } = useIssueFilters(issues);

  const finalFilteredIssues = useMemo(() => {
    let result = filteredIssues;
    if (votedOnly && userId) {
      result = result.filter((issue: IssueLike & { upvotes?: { userId: string }[] }) => issue.upvotes?.some((u: { userId: string }) => u.userId === userId));
    }
    return result;
  }, [filteredIssues, votedOnly, userId]);

  if (!token) return null;

  return (
    <>
      <Topbar 
        title={votedOnly ? 'Issues You Supported' : filterParams.status === 'ACTIVE' ? 'Open Campus Issues' : filterParams.status === 'RESOLVED' ? 'Resolved Issues' : 'Campus Issues'}
        subtitle={votedOnly ? 'Issues you have upvoted on campus.' : 'Browse, vote, and track all reported campus maintenance requests.'}
      />

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        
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

        {/* ── Issue List ── */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading campus issues...</p>
          </div>
        ) : !finalFilteredIssues || finalFilteredIssues.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center bg-card border border-border rounded-lg">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-muted-foreground opacity-60" />
            </div>
            <h3 className="text-[18px] font-bold text-foreground mb-2">No matching issues</h3>
            <p className="text-[14px] text-muted-foreground max-w-xs">No issues found matching your selected search query or filters.</p>
          </div>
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
      </div>
    </>
  );
}

export default function AllIssuesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
          <Loader2 className="mb-3 h-8 w-8 animate-spin" />
          <p className="text-[14px] font-medium">Loading campus issues...</p>
        </div>
      }
    >
      <AllIssuesPageContent />
    </Suspense>
  );
}
