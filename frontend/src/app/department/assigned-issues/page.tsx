'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ImpactLevelBadge, ImpactSummaryBadge } from '@/components/issues/impact-indicator';
import { useAuthToken } from '@/lib/use-auth-token';
import type { ImpactLevel } from '@smart-campus/shared';

type Issue = {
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
      const response = await fetch('http://localhost:3001/api/auth/profile', {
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
      const response = await fetch(
        `http://localhost:3001/api/issues?sortBy=${sortBy}&sortOrder=desc`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error('Failed to fetch issues');
      return response.json();
    },
    enabled: !!token,
  });

  const assignedIssues = issues.filter(
    (issue) => issue.status !== 'RESOLVED' && issue.status !== 'REJECTED'
  );

  if (!token) return null;

  return (
    <div className="space-y-6 p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isManager ? 'Assigned Issues' : 'My Tasks'}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {isManager
              ? 'Prioritize work using real-time student impact data.'
              : 'Tasks assigned to you that need resolution.'}
          </p>
        </div>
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
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <table className="w-full text-left">
            <thead className="border-b border-border bg-secondary/20">
              <tr>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">Issue</th>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">Affected</th>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">Votes</th>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">Impact</th>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {assignedIssues.map((issue) => (
                <tr
                  key={issue.id}
                  onClick={() => router.push(`/department/issues/${issue.id}`)}
                  className="cursor-pointer hover:bg-secondary/30"
                >
                  <td className="px-5 py-4">
                    <p className="text-[14px] font-semibold text-foreground">{issue.title}</p>
                    <p className="text-[12px] text-muted-foreground">{issue.location}</p>
                  </td>
                  <td className="px-5 py-4">
                    <ImpactSummaryBadge
                      affectedStudentsCount={issue.affectedStudentsCount}
                      impactLevel={issue.impactLevel}
                    />
                  </td>
                  <td className="px-5 py-4 text-[13px] font-semibold">{issue.supportVotesCount}</td>
                  <td className="px-5 py-4">
                    <ImpactLevelBadge impactLevel={issue.impactLevel} />
                  </td>
                  <td className="px-5 py-4 text-[13px] capitalize text-muted-foreground">
                    {issue.status.replace('_', ' ').toLowerCase()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
