'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import Topbar from '@/components/layout/topbar';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  ThumbsUp,
  Loader2,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Building2,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ImpactSummaryBadge, ImpactLevelBadge } from '@/components/issues/impact-indicator';
import type { ImpactLevel } from '@smart-campus/shared';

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

const CATEGORIES = [
  { value: 'ALL', label: 'All Categories' },
  { value: 'DORMITORY', label: '🏠 Dormitory' },
  { value: 'WATER', label: '💧 Water' },
  { value: 'ELECTRICITY', label: '⚡ Electricity' },
  { value: 'CLASSROOM', label: '📚 Classroom' },
  { value: 'CAFETERIA', label: '🍽️ Cafeteria' },
  { value: 'ENVIRONMENT', label: '🌿 Environment' },
  { value: 'SECURITY', label: '🔒 Security' },
];

const OPEN_STATUSES = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION'];

const STATUSES = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'OPEN', label: '🟢 Open (Active)' },
  { value: 'REPORTED', label: '🔵 Reported' },
  { value: 'ASSIGNED', label: '🟡 Assigned' },
  { value: 'IN_PROGRESS', label: '🟠 In Progress' },
  { value: 'VERIFICATION', label: '🟣 Verification' },
  { value: 'RESOLVED', label: '🟢 Resolved' },
  { value: 'REJECTED', label: '🔴 Rejected' },
];

function AllIssuesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [buildingFilter, setBuildingFilter] = useState('ALL');
  const [votedOnly, setVotedOnly] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  useEffect(() => {
    const status = searchParams.get('status');
    const voted = searchParams.get('voted');

    if (status === 'open') setStatusFilter('OPEN');
    else if (status) setStatusFilter(status);

    setVotedOnly(voted === 'true');
  }, [searchParams]);

  const upvoteMutation = useMutation({
    mutationFn: async (issueId: string) => {
      const response = await fetch(`http://localhost:3001/api/issues/${issueId}/upvote`, {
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

  // Compile unique buildings/locations dynamically from the fetched issues list
  const buildings = Array.from(
    new Set(
      issues
        ?.map((issue: any) => {
          const firstPart = issue.location.split(',')[0].trim();
          return firstPart;
        })
        .filter(Boolean) || []
    )
  ) as string[];

  // Perform multi-criteria filtering and searching locally
  const filteredIssues = issues?.filter((issue: any) => {
    const titleMatch = issue.title?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false;
    const descMatch = issue.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false;
    const locMatch = issue.location?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false;
    const matchesSearch = titleMatch || descMatch || locMatch;

    const matchesCategory = categoryFilter === 'ALL' || issue.category === categoryFilter;
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'OPEN'
          ? OPEN_STATUSES.includes(issue.status)
          : issue.status === statusFilter;
    const matchesVoted =
      !votedOnly || issue.upvotes?.some((u: { userId: string }) => u.userId === userId);
    
    const matchesBuilding = 
      buildingFilter === 'ALL' || 
      issue.location?.toLowerCase().startsWith(buildingFilter.toLowerCase()) ||
      issue.location?.toLowerCase().includes(buildingFilter.toLowerCase());

    return matchesSearch && matchesCategory && matchesStatus && matchesVoted && matchesBuilding;
  });

  return (
    <>
      <Topbar 
        title={votedOnly ? 'Issues You Supported' : statusFilter === 'OPEN' ? 'Open Campus Issues' : statusFilter === 'RESOLVED' ? 'Resolved Issues' : 'Campus Issues'}
        subtitle={votedOnly ? 'Issues you have upvoted on campus.' : 'Browse, vote, and track all reported campus maintenance requests.'}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
      />

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        
        {/* ── Search & Filter Panel ── */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search issues by title, description or location..."
                className="h-10 pl-9 w-full rounded-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Reset Filters Option (when any filter is active) */}
            {(categoryFilter !== 'ALL' || statusFilter !== 'ALL' || buildingFilter !== 'ALL' || votedOnly || searchQuery !== '') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setStatusFilter('ALL');
                  setBuildingFilter('ALL');
                  setVotedOnly(false);
                  router.replace('/student/issues');
                }}
                className="text-[13px] font-semibold text-primary hover:underline self-end md:self-auto py-2"
              >
                Clear All
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border/60">
            {/* Category Filter */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-muted-foreground flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" /> Category
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            {/* Building Filter */}
            <div className="space-y-1.5">
              <label className="text-[12px] font-semibold text-muted-foreground flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" /> Building / Zone
              </label>
              <select
                value={buildingFilter}
                onChange={(e) => setBuildingFilter(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="ALL">All Buildings</option>
                {buildings.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ── Issue List ── */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading campus issues...</p>
          </div>
        ) : !filteredIssues || filteredIssues.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center bg-card border border-border rounded-xl">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-muted-foreground opacity-60" />
            </div>
            <h3 className="text-[18px] font-bold text-foreground mb-2">No matching issues</h3>
            <p className="text-[14px] text-muted-foreground max-w-xs">No issues found matching your selected search query or filters.</p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            {filteredIssues.map((issue: any, index: number) => {
              const status = statusConfig[issue.status] ?? { label: 'Reported', class: 'text-blue-500 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500' };
              const emoji = categoryEmoji[issue.category] ?? '📋';
              const deptName = issue.assignedDepartment?.name || 'Not Assigned';

              return (
                <div
                  key={issue.id}
                  onClick={() => router.push(`/student/issues/${issue.id}`)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-5 hover:bg-secondary/40 transition-colors cursor-pointer group ${
                    index < filteredIssues.length - 1 ? 'border-b border-border' : ''
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0 text-[20px] shadow-sm">
                      {emoji}
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <h3 className="text-[15px] font-semibold text-foreground group-hover:text-primary transition-colors truncate pr-4">
                        {issue.title}
                      </h3>
                      
                      <div className="flex flex-wrap items-center gap-y-1.5 gap-x-4 text-[12px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-muted-foreground/80" />
                          {issue.location}
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1 font-medium text-foreground/80">
                          <Building2 className="w-3.5 h-3.5 text-muted-foreground/80" />
                          {deptName}
                        </span>
                        <span>·</span>
                        <span>{new Date(issue.createdAt).toLocaleDateString()}</span>
                        {(issue.affectedStudentsCount ?? 0) > 0 && (
                          <>
                            <span>·</span>
                            <ImpactSummaryBadge
                              affectedStudentsCount={issue.affectedStudentsCount}
                              impactLevel={(issue.impactLevel ?? 'LOW') as ImpactLevel}
                            />
                          </>
                        )}
                        {issue.impactLevel && (
                          <>
                            <span>·</span>
                            <ImpactLevelBadge impactLevel={issue.impactLevel as ImpactLevel} />
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 border-t border-border/40 sm:border-0 pt-3 sm:pt-0">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-semibold border ${status.class}`}>
                      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${status.dot}`} />
                      {status.label}
                    </span>

                    <div className="flex items-center gap-3">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          upvoteMutation.mutate(issue.id);
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                          issue.upvotes?.some((u: any) => u.userId === userId)
                            ? 'text-primary bg-primary/10 border-primary/20 hover:bg-primary/20'
                            : 'text-muted-foreground hover:bg-secondary hover:text-foreground border-border/80'
                        }`}
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${issue.upvotes?.some((u: any) => u.userId === userId) ? 'fill-current' : ''}`} />
                        <span className="text-[13px] font-semibold">{issue.upvotes?.length ?? 0}</span>
                      </button>
                      <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                </div>
              );
            })}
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
