'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { IssueCard } from '@/features/issues/components/issue-card';
import Topbar from '@/components/layout/topbar';
import { useAuthToken } from '@/lib/use-auth-token';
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
  const token = useAuthToken();
  const [sortBy, setSortBy] = useState<'impactLevel' | 'affectedStudentsCount'>('impactLevel');

  useEffect(() => {
    if (token === null) router.push('/login');
  }, [router, token]);

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
    enabled: !!token,
  });

  const isManager = userProfile?.isManager ?? false;

  const { data: issues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ['department-issues', token, sortBy],
    queryFn: async () => {
      const response = await fetchWithAuth(
        `/api/issues?sortBy=${sortBy}&sortOrder=desc`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error('Failed to fetch issues');
      const { data } = await response.json();
      return data;
    },
    enabled: !!token,
  });

  const assignedIssues = issues.filter(
    (issue) => issue.status !== 'RESOLVED' && issue.status !== 'REJECTED'
  );

  if (!token) return null;

  return (
    <>
      <Topbar 
        title={isManager ? 'Assigned Issues' : 'My Tasks'} 
        subtitle={isManager ? 'Prioritize work using real-time student impact data.' : 'Tasks assigned to you that need resolution.'} 
      />
      <div className="space-y-6 p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-end">
        <select
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as 'impactLevel' | 'affectedStudentsCount')
          }
          className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] sm:w-56"
        >
          <option value="impactLevel">Sort by impact level</option>
          <option value="affectedStudentsCount">Sort by affected students</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading assigned issues...
        </div>
      ) : assignedIssues.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-secondary/30 p-10 text-center">
          <p className="font-semibold text-foreground">No active assigned issues</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assignedIssues.map((issue) => (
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
