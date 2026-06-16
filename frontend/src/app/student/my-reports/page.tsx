'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { ImpactSummaryBadge } from '@/components/issues/impact-indicator';
import type { ImpactLevel } from '@smart-campus/shared';
import {
  CheckCircle2,
  Loader2,
} from 'lucide-react';

const statusConfig: Record<string, { label: string; class: string; dot: string }> = {
  REPORTED: { label: 'Reported', class: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500' },
  ASSIGNED: { label: 'Assigned', class: 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20', dot: 'bg-yellow-500' },
  IN_PROGRESS: { label: 'In Progress', class: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20', dot: 'bg-amber-500' },
  VERIFICATION: { label: 'Verification', class: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20', dot: 'bg-purple-500' },
  RESOLVED: { label: 'Resolved', class: 'text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20', dot: 'bg-green-500' },
  REJECTED: { label: 'Rejected', class: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20', dot: 'bg-red-500' },
};

const categoryEmoji: Record<string, string> = {
  DORMITORY: '🏠',
  WATER: '💧',
  ELECTRICITY: '⚡',
  CLASSROOM: '📚',
  CAFETERIA: '🍽️',
  ENVIRONMENT: '🌿',
  SECURITY: '🔒',
};

export default function MyReportsPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  const { data: issues, isLoading } = useQuery({
    queryKey: ['issues'],
    queryFn: async () => {
      const response = await fetch('http://localhost:3001/api/issues', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          router.push('/login');
        }
        throw new Error('Failed to fetch');
      }
      return response.json();
    },
    enabled: !!token,
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetch('http://localhost:3001/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
    enabled: !!token,
  });

  const userId = profile?.id;

  if (!token) return null;

  // Filter issues to only those authored by the current user
  const myReports = issues?.filter((issue: any) => issue.authorId === userId);

  return (
    <>
      <Topbar title="My Reports" subtitle="Track the status of issues you have reported." />

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        {/* ── Issue List ── */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading your reports...</p>
          </div>
        ) : !myReports || myReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <h3 className="text-[18px] font-bold text-foreground mb-2">No reports yet</h3>
            <p className="text-[14px] text-muted-foreground max-w-xs">You haven't reported any issues yet. When you do, they will appear here.</p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-secondary/10">
                    <th className="px-6 py-4 text-[13px] font-semibold text-muted-foreground uppercase tracking-wider">Title</th>
                    <th className="px-6 py-4 text-[13px] font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-[13px] font-semibold text-muted-foreground uppercase tracking-wider">Department</th>
                    <th className="px-6 py-4 text-[13px] font-semibold text-muted-foreground uppercase tracking-wider">Impact</th>
                    <th className="px-6 py-4 text-[13px] font-semibold text-muted-foreground uppercase tracking-wider">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myReports.map((issue: any) => {
                    const status = statusConfig[issue.status] ?? { label: 'Reported', class: 'text-blue-500 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500' };
                    const emoji = categoryEmoji[issue.category] ?? '📋';
                    const deptName = issue.assignedDepartment?.name || 'Not Assigned';
                    const createdDate = new Date(issue.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    });

                    return (
                      <tr 
                        key={issue.id} 
                        onClick={() => router.push(`/student/issues/${issue.id}`)}
                        className="hover:bg-secondary/30 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span className="text-[18px]">{emoji}</span>
                            <span className="text-[14px] font-semibold text-foreground group-hover:text-primary transition-colors truncate max-w-xs sm:max-w-md block">
                              {issue.title}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-medium border ${status.class}`}>
                            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${status.dot}`} />
                            {status.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-[13px] text-muted-foreground">
                          {deptName}
                        </td>
                        <td className="px-6 py-4">
                          {(issue.affectedStudentsCount ?? 0) > 0 ? (
                            <ImpactSummaryBadge
                              affectedStudentsCount={issue.affectedStudentsCount}
                              impactLevel={(issue.impactLevel ?? 'LOW') as ImpactLevel}
                            />
                          ) : (
                            <span className="text-[13px] text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-[13px] text-muted-foreground">
                          {createdDate}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
