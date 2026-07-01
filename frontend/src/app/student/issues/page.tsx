'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import Topbar from '@/components/layout/topbar';
import {
  AlertTriangle,
  Loader2,
  Search,
  SlidersHorizontal,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { IssueCard } from '@/components/issues/issue-card';
import type { IssueLike } from '@/lib/design-system';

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
          localStorage.removeItem('refreshToken');
          router.push('/login');
        }
        const errorBody = await response.json().catch(() => response.text());
        console.error(`Failed to fetch issues: Status ${response.status}`, errorBody);
        throw new Error('Failed to fetch issues');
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
        <div className="rounded-xl border border-border bg-card p-5 shadow-card space-y-4">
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
          <div className="space-y-3">
            {filteredIssues.map((issue: IssueLike) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                compact
                onClick={() => router.push(`/student/issues/${issue.id}`)}
                onUpvote={(e) => {
                  e.stopPropagation();
                  upvoteMutation.mutate(issue.id);
                }}
                hasUpvoted={issue.upvotes?.some((u) => u.userId === userId)}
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
