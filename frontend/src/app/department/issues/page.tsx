'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { ImpactLevelBadge } from '@/components/issues/impact-indicator';
import type { ImpactLevel } from '@smart-campus/shared';

type Issue = {
  id: string;
  title: string;
  status: 'REPORTED' | 'ASSIGNED' | 'IN_PROGRESS' | 'VERIFICATION' | 'RESOLVED' | 'REJECTED';
  location: string;
  category: string;
  affectedStudentsCount: number;
  impactLevel: ImpactLevel;
  createdAt: string;
  updatedAt: string;
};

const STATUS_CONFIG: Record<Issue['status'], { label: string; color: string }> = {
  REPORTED: { label: 'Reported', color: 'bg-blue-500/20 text-blue-700' },
  ASSIGNED: { label: 'Assigned', color: 'bg-purple-500/20 text-purple-700' },
  IN_PROGRESS: { label: 'In Progress', color: 'bg-amber-500/20 text-amber-700' },
  VERIFICATION: { label: 'Verification', color: 'bg-teal-500/20 text-teal-700' },
  RESOLVED: { label: 'Resolved', color: 'bg-emerald-500/20 text-emerald-700' },
  REJECTED: { label: 'Rejected', color: 'bg-red-500/20 text-red-700' },
};

export default function DepartmentIssuesPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<Issue['status'] | ''>('');
  const [sortBy, setSortBy] = useState<'impactLevel' | 'affectedStudentsCount'>('impactLevel');

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) router.push('/login');
    else setToken(t);
  }, [router]);

  const { data: allIssues = [], isLoading } = useQuery<Issue[]>({
    queryKey: ['department-all-issues', token],
    queryFn: async () => {
      const response = await fetch('http://localhost:3001/api/issues', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch issues');
      return response.json();
    },
    enabled: !!token,
  });

  const filteredAndSortedIssues = useMemo(() => {
    let result = allIssues;

    // Filter by search term
    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter(
        (issue) =>
          issue.title.toLowerCase().includes(searchLower) ||
          issue.location.toLowerCase().includes(searchLower)
      );
    }

    // Filter by status
    if (statusFilter) {
      result = result.filter((issue) => issue.status === statusFilter);
    }

    // Sort
    result = [...result].sort((a, b) => {
      if (sortBy === 'impactLevel') {
        const impactRank: Record<ImpactLevel, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
        return (impactRank[b.impactLevel] ?? 0) - (impactRank[a.impactLevel] ?? 0);
      } else {
        return b.affectedStudentsCount - a.affectedStudentsCount;
      }
    });

    return result;
  }, [allIssues, search, statusFilter, sortBy]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (!token) return null;

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Assigned Issues</h1>
        <p className="mt-1 text-muted-foreground">
          Manage and prioritize issues assigned to your department.
        </p>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-sm">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by title or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-[13px] placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filters Row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-1 gap-3">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as Issue['status'] | '')}
              className="flex h-9 rounded-lg border border-input bg-background px-3 text-[12px] focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_CONFIG).map(([status, config]) => (
                <option key={status} value={status}>
                  {config.label}
                </option>
              ))}
            </select>

            {/* Sort By */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'impactLevel' | 'affectedStudentsCount')}
              className="flex h-9 rounded-lg border border-input bg-background px-3 text-[12px] focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="impactLevel">Sort by impact level</option>
              <option value="affectedStudentsCount">Sort by affected students</option>
            </select>
          </div>

          {/* Results count */}
          <div className="text-[12px] font-semibold text-muted-foreground">
            {filteredAndSortedIssues.length} issue{filteredAndSortedIssues.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading issues...
        </div>
      ) : filteredAndSortedIssues.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-secondary/30 p-10 text-center">
          <p className="font-semibold text-foreground">No issues found</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {search || statusFilter ? 'Try adjusting your search or filter' : 'No assigned issues yet'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
          <table className="w-full text-left">
            <thead className="border-b border-border bg-secondary/20">
              <tr>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                  Title
                </th>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                  Status
                </th>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                  Impact
                </th>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                  Affected Students
                </th>
                <th className="px-5 py-3 text-[12px] font-semibold uppercase text-muted-foreground">
                  Assigned Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredAndSortedIssues.map((issue) => {
                const statusConfig = STATUS_CONFIG[issue.status];
                return (
                  <tr
                    key={issue.id}
                    onClick={() => router.push(`/student/issues/${issue.id}`)}
                    className="cursor-pointer transition-colors hover:bg-secondary/30"
                  >
                    <td className="px-5 py-4">
                      <p className="max-w-xs truncate text-[13px] font-semibold text-foreground">
                        {issue.title}
                      </p>
                      <p className="text-[12px] text-muted-foreground">{issue.location}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusConfig.color}`}
                      >
                        {statusConfig.label}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <ImpactLevelBadge impactLevel={issue.impactLevel} />
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center rounded-lg bg-primary/10 px-2.5 py-1 text-[12px] font-semibold text-primary">
                        {issue.affectedStudentsCount}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-[12px] text-muted-foreground whitespace-nowrap">
                      {formatDate(issue.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
