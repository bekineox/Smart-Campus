'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderHeading,
  PageHeaderDescription,
  PageHeaderActions,
} from '@/components/layout/page-header';
import {
  DepartmentQueueView,
  QueueViewToggle,
  type QueueIssueItem,
  type QueueViewMode,
} from '@/features/issues/components/department-queue-view';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function DepartmentAssignedIssuesPage() {
  const [sortBy, setSortBy] = useState<'impactLevel' | 'affectedStudentsCount'>('impactLevel');
  const [viewMode, setViewMode] = useState<QueueViewMode>('table');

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

  const { data: issues = [], isLoading } = useQuery<QueueIssueItem[]>({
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
    ? 'Prioritize department workload using SLA targets and student impact.'
    : 'Tasks assigned to you awaiting action or completion.';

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
            <QueueViewToggle value={viewMode} onChange={setViewMode} />
            <Select
              value={sortBy}
              onValueChange={(value) => setSortBy(value as 'impactLevel' | 'affectedStudentsCount')}
            >
              <SelectTrigger className="w-[180px] bg-card" aria-label="Sort by">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="impactLevel">Sort by Priority</SelectItem>
                <SelectItem value="affectedStudentsCount">Sort by Students Affected</SelectItem>
              </SelectContent>
            </Select>
          </PageHeaderActions>
        </PageHeader>

        <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
          <span>
            <span className="font-semibold text-foreground tabular-nums">
              {assignedIssues.length}
            </span>{' '}
            active task{assignedIssues.length !== 1 ? 's' : ''}
          </span>
        </div>

        <DepartmentQueueView
          issues={assignedIssues}
          viewMode={viewMode}
          isLoading={isLoading}
          getHref={(id) => `/department/issues/${id}`}
          emptyTitle="All caught up"
          emptyDescription={
            isManager
              ? 'No active issues are currently pending in your department queue.'
              : 'You have no assigned tasks right now.'
          }
        />
      </PageContainer>
    </div>
  );
}
