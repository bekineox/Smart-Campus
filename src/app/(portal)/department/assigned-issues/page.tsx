'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { IssueCard } from '@/features/issues/components/issue-card';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader, PageHeaderHeading, PageHeaderDescription, PageHeaderActions } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { CardSkeletonList } from '@/components/ui/feedback/loading-state';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ImpactLevel } from '@/shared';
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

export default function DepartmentAssignedIssuesPage() {
  const router = useRouter();
  const [sortBy, setSortBy] = useState<'impactLevel' | 'affectedStudentsCount'>('impactLevel');

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile', {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
  });

  const isManager = userProfile?.isManager ?? false;

  const { data: issues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ['department-issues', sortBy],
    queryFn: async () => {
      const response = await fetchWithAuth(
        `/api/issues?sortBy=${sortBy}&sortOrder=desc`,
        { credentials: 'include' }
      );
      if (!response.ok) throw new Error('Failed to fetch issues');
      const { data } = await response.json();
      return data;
    },
  });

  const assignedIssues = issues.filter(
    (issue) => issue.status !== 'RESOLVED' && issue.status !== 'REJECTED'
  );

  const pageTitle = isManager ? 'Assigned Issues' : 'My Tasks';
  const pageSubtitle = isManager
    ? 'Prioritize work using real-time student impact data.'
    : 'Tasks assigned to you that need resolution.';

  return (
    <div className="min-h-screen bg-background">
      <Topbar title={pageTitle} subtitle={pageSubtitle} />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>{pageTitle}</PageHeaderHeading>
            <PageHeaderDescription>{pageSubtitle}</PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Select
              value={sortBy}
              onValueChange={(value) =>
                setSortBy((value as 'impactLevel' | 'affectedStudentsCount') ?? 'impactLevel')
              }
            >
              <SelectTrigger className="w-56 bg-card" aria-label="Sort assigned issues">
                <SelectValue placeholder="Sort issues" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="impactLevel">Sort by impact level</SelectItem>
                <SelectItem value="affectedStudentsCount">Sort by affected students</SelectItem>
              </SelectContent>
            </Select>
          </PageHeaderActions>
        </PageHeader>

        {isLoading ? (
          <CardSkeletonList count={6} />
        ) : assignedIssues.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No active assigned issues"
            description="All assigned tasks in your queue are resolved."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {assignedIssues.map((issue) => (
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
