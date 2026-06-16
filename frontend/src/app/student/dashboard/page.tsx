'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BarChart3,
  MapPin,
  ThumbsUp,
  Loader2,
  ChevronRight,
  ClipboardList,
  Search,
} from 'lucide-react';
import { ImpactSummaryBadge } from '@/components/issues/impact-indicator';
import type { ImpactLevel } from '@smart-campus/shared';

// ── Status / Priority helpers ──
const statusConfig: Record<string, { label: string; class: string }> = {
  REPORTED: { label: 'Reported', class: 'badge-open' },
  ASSIGNED: { label: 'Assigned', class: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' },
  IN_PROGRESS: { label: 'In Progress', class: 'badge-in-progress' },
  VERIFICATION: { label: 'Verification', class: 'bg-purple-500/10 text-purple-500 border-purple-500/20' },
  RESOLVED: { label: 'Resolved', class: 'badge-resolved' },
  REJECTED: { label: 'Rejected', class: 'badge-closed' },
};

const priorityConfig: Record<string, { label: string; class: string }> = {
  CRITICAL: { label: 'Critical', class: 'badge-critical' },
  HIGH: { label: 'High', class: 'badge-high' },
  MEDIUM: { label: 'Medium', class: 'badge-medium' },
  LOW: { label: 'Low', class: 'badge-low' },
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

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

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

  if (!token) return null;

  // ── KPI calculations ──
  const total = issues?.length ?? 0;
  const myReports = issues?.filter((i: any) => i.authorId === profile?.id).length ?? 0;
  const openIssues = issues?.filter((i: any) => 
    i.status === 'REPORTED' || 
    i.status === 'ASSIGNED' || 
    i.status === 'IN_PROGRESS' || 
    i.status === 'VERIFICATION'
  ).length ?? 0;
  const resolvedIssues = issues?.filter((i: any) => i.status === 'RESOLVED').length ?? 0;
  
  let votesContributed = 0;
  if (issues && profile?.id) {
    issues.forEach((issue: any) => {
      if (issue.upvotes?.some((u: any) => u.userId === profile.id)) {
        votesContributed++;
      }
    });
  }

  const kpis = [
    { label: 'My Reports', value: myReports, subtitle: 'Issues Reported', icon: BarChart3, color: 'text-primary', bg: 'bg-primary/10', href: '/student/my-reports' },
    { label: 'Open Issues', value: openIssues, subtitle: 'Still Active', icon: AlertTriangle, color: 'text-orange-500', bg: 'bg-orange-500/10', href: '/student/issues?status=open' },
    { label: 'Resolved Issues', value: resolvedIssues, subtitle: 'Resolved', icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10', href: '/student/issues?status=RESOLVED' },
    { label: 'Votes Contributed', value: votesContributed, subtitle: 'Issues Supported', icon: ThumbsUp, color: 'text-purple-500', bg: 'bg-purple-500/10', href: '/student/issues?voted=true' },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
  const firstName = profile?.name ? profile.name.split(' ')[0] : 'User';
  const userId = profile?.id;

  // Generate recent updates
  const recentUpdates = issues
    ? [...issues]
        .sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 4)
        .map((issue: any) => {
          let text = '';
          if (issue.status === 'RESOLVED') text = 'Marked as Resolved';
          else if (issue.status === 'IN_PROGRESS') text = 'Status changed to In Progress';
          else if (issue.status === 'CLOSED') text = 'Issue Closed';
          else if (issue.assignedDepartment) text = `Assigned to ${issue.assignedDepartment.name}`;
          else text = 'Recently Reported';

          return {
            id: issue.id,
            title: issue.title,
            emoji: categoryEmoji[issue.category] ?? '📋',
            text,
          };
        })
    : [];

  return (
    <div className="min-h-screen bg-background">
      <Topbar title={`${greeting}, ${firstName} 👋`} subtitle="Report campus issues and track their progress." />

      <div className="p-6 space-y-6">
        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi) => (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="group relative flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/30 hover:bg-secondary/20 hover:shadow-sm"
            >
              <div className="mb-4 flex items-start justify-between">
                <p className="text-[14px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">{kpi.label}</p>
                <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${kpi.bg}`}>
                  <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                </div>
              </div>
              <div>
                <h3 className="text-3xl font-bold text-foreground group-hover:text-primary transition-colors">
                  {isLoading ? '—' : kpi.value}
                </h3>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="text-[12px] text-muted-foreground">{kpi.subtitle}</p>
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* ── Quick Actions ── */}
        <div className="space-y-4">
          <h2 className="text-[18px] font-bold text-foreground">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link href="/student/report-issue" className="block">
              <Button variant="outline" className="w-full h-[72px] text-[16px] font-semibold justify-start px-6 bg-card hover:bg-secondary/80 border-border transition-all">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mr-4">
                  <PlusCircle className="w-5 h-5 text-primary" />
                </div>
                Report New Issue
              </Button>
            </Link>
            <Link href="/student/my-reports" className="block">
              <Button variant="outline" className="w-full h-[72px] text-[16px] font-semibold justify-start px-6 bg-card hover:bg-secondary/80 border-border transition-all">
                <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center mr-4">
                  <ClipboardList className="w-5 h-5 text-amber-500" />
                </div>
                View My Reports
              </Button>
            </Link>
            <Link href="/student/issues" className="block">
              <Button variant="outline" className="w-full h-[72px] text-[16px] font-semibold justify-start px-6 bg-card hover:bg-secondary/80 border-border transition-all">
                <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center mr-4">
                  <Search className="w-5 h-5 text-purple-500" />
                </div>
                Browse Campus Issues
              </Button>
            </Link>
          </div>
        </div>

        {/* ── Main Content Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Recent Issues */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-foreground">Recent Issues</h2>
              <Link href="/student/report-issue">
                <Button className="h-9 rounded-lg text-[13px] font-semibold">
                  <PlusCircle className="w-4 h-4 mr-2" /> Report Issue
                </Button>
              </Link>
            </div>

        {/* ── Issue List ── */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading issues...</p>
          </div>
        ) : total === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <h3 className="text-[18px] font-bold text-foreground mb-2">All clear!</h3>
            <p className="text-[14px] text-muted-foreground mb-6 max-w-xs">No issues have been reported yet. Be the first to make a difference.</p>
            <Link href="/student/report-issue">
              <Button className="rounded-lg">Report an Issue</Button>
            </Link>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            {issues.map((issue: any, index: number) => {
              const status = statusConfig[issue.status] ?? statusConfig.OPEN;
              const priority = priorityConfig[issue.priority] ?? priorityConfig.MEDIUM;
              const emoji = categoryEmoji[issue.category] ?? '📋';

              return (
                <div
                  key={issue.id}
                  onClick={() => router.push(`/student/issues/${issue.id}`)}
                  className={`flex items-center gap-4 px-5 py-4 hover:bg-secondary/50 transition-colors cursor-pointer group ${
                    index < issues.length - 1 ? 'border-b border-border' : ''
                  }`}
                >
                  {/* Category Emoji */}
                  <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0 text-[18px]">
                    {emoji}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-[14px] font-semibold text-foreground truncate">{issue.title}</h3>
                    </div>
                    <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {issue.location}
                      </span>
                      <span>·</span>
                      <span>{issue.author?.name ?? 'Unknown'}</span>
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
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${priority.class}`}>
                      {priority.label}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${status.class}`}>
                      {status.label}
                    </span>
                  </div>

                  {/* Votes + Arrow */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        upvoteMutation.mutate(issue.id);
                      }}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                        issue.upvotes?.some((u: any) => u.userId === userId)
                          ? 'text-primary bg-primary/10 hover:bg-primary/20'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                      }`}
                    >
                      <ThumbsUp className={`w-3.5 h-3.5 ${issue.upvotes?.some((u: any) => u.userId === userId) ? 'fill-current' : ''}`} />
                      <span className="text-[12px] font-medium">{issue.upvotes?.length ?? 0}</span>
                    </button>
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
          </div>

          {/* Right Column: Recent Updates Widget */}
          <div className="space-y-4">
            <h2 className="text-[18px] font-bold text-foreground">Recent Updates</h2>
            <div className="bg-card border border-border rounded-xl p-5">
              {recentUpdates.length === 0 ? (
                <p className="text-[13px] text-muted-foreground text-center py-4">No recent updates.</p>
              ) : (
                <div className="space-y-2">
                  {recentUpdates.map((update, idx) => (
                    <Link href={`/student/issues/${update.id}`} key={update.id} className="block">
                      <div className={`flex items-start gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-colors cursor-pointer ${idx < recentUpdates.length - 1 ? 'border-b border-border' : ''}`}>
                        <div className="text-[18px] mt-0.5">{update.emoji}</div>
                        <div>
                          <h4 className="text-[14px] font-semibold text-foreground line-clamp-1 mb-0.5 group-hover:text-primary transition-colors">{update.title}</h4>
                          <p className="text-[13px] text-muted-foreground">{update.text}</p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
