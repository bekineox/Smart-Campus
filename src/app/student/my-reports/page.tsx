'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Topbar from '@/components/layout/topbar';
import { formatIssueTicketId, type IssueLike } from '@/lib/design-system';
import { StatusBadge } from '@/components/ui/status-badge';
import type { ImpactLevel } from '@/shared';
import { ImpactSummaryBadge } from '@/components/issues/impact-indicator';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MyReportsPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) router.push('/login');
    else setToken(t);
  }, [router]);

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
        throw new Error('Failed to fetch');
      }
      const json = await response.json();
      return json.data ?? json;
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
      const json = await res.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  if (!token) return null;

  const myReports = issues.filter((issue) => issue.authorId === profile?.id);

  return (
    <>
      <Topbar title="My Reports" subtitle="Track the status of issues you have reported." />

      <div className="space-y-6 p-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card py-24 text-muted-foreground shadow-card">
            <Loader2 className="mb-3 h-8 w-8 animate-spin" />
            <p className="text-[14px] font-medium">Loading your reports...</p>
          </div>
        ) : myReports.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-border bg-card py-24 text-center shadow-card">
            <CheckCircle2 className="mb-4 h-10 w-10 text-[#16A34A]" />
            <h3 className="text-[18px] font-bold text-foreground">No reports yet</h3>
            <p className="mt-2 max-w-xs text-[14px] text-muted-foreground">
              You haven&apos;t reported any issues yet. When you do, they will appear here.
            </p>
            <Link href="/student/report-issue" className="mt-6">
              <Button className="rounded-lg">Report an Issue</Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-secondary/40">
                    <th className="px-6 py-4 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Issue
                    </th>
                    <th className="px-6 py-4 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Status
                    </th>
                    <th className="px-6 py-4 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Department
                    </th>
                    <th className="px-6 py-4 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Impact
                    </th>
                    <th className="px-6 py-4 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myReports.map((issue) => (
                    <tr
                      key={issue.id}
                      onClick={() => router.push(`/student/issues/${issue.id}`)}
                      className="group cursor-pointer transition-colors hover:bg-secondary/40"
                    >
                      <td className="px-6 py-4">
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {formatIssueTicketId(issue.id, issue.category)}
                        </p>
                        <p className="mt-0.5 max-w-md truncate text-[14px] font-semibold text-foreground group-hover:text-primary">
                          {issue.title}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="px-6 py-4 text-[13px] text-secondary-foreground">
                        {issue.assignedDepartment?.name ?? 'Not Assigned'}
                      </td>
                      <td className="px-6 py-4">
                        {(issue.affectedStudentsCount ?? 0) > 0 ? (
                          <ImpactSummaryBadge
                            affectedStudentsCount={issue.affectedStudentsCount!}
                            impactLevel={(issue.impactLevel ?? 'LOW') as ImpactLevel}
                          />
                        ) : (
                          <span className="text-[13px] text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono text-[12px] text-muted-foreground">
                        {new Date(issue.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
