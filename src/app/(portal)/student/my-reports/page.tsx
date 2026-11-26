'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader, PageHeaderHeading, PageHeaderDescription, PageHeaderActions } from '@/components/layout/page-header';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';
import { formatIssueTicketId, type IssueLike } from '@/lib/design-system';
import { StatusBadge } from '@/components/ui/status-badge';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';
import type { ImpactLevel } from '@/shared';
import { ImpactSummaryBadge } from '@/features/issues/components/impact-indicator';
import { CheckCircle2, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MyReportsPage() {
  const router = useRouter();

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
        throw new Error('Failed to fetch');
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

  const myReports = issues.filter((issue) => issue.authorId === profile?.id);

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="My Reports" subtitle="Track the status of issues you have reported." />

      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>My Reports</PageHeaderHeading>
            <PageHeaderDescription>
              Track the status and progress of facility issues you submitted.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Link href="/student/report-issue">
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Report Issue
              </Button>
            </Link>
          </PageHeaderActions>
        </PageHeader>

        {isLoading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : myReports.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No reports yet"
            description="You haven't reported any issues yet. When you do, they will appear here."
            action={
              <Link href="/student/report-issue">
                <Button className="rounded-lg">Report an Issue</Button>
              </Link>
            }
          />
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
                        <div className="flex items-center gap-3">
                          <CategoryIconBadge category={issue.category} size="sm" />
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] text-muted-foreground">
                              {formatIssueTicketId(issue.id, issue.category)}
                            </p>
                            <p className="mt-0.5 max-w-md truncate text-[14px] font-semibold text-foreground group-hover:text-primary">
                              {issue.title}
                            </p>
                          </div>
                        </div>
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
                      <td className="px-6 py-4 font-mono text-[12px] text-muted-foreground whitespace-nowrap">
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
      </PageContainer>
    </div>
  );
}
