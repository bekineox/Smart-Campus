'use client';

import { fetchWithAuth } from '@/lib/api';
import { useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Topbar from '@/components/layout/topbar';
import { Loader2, CheckCircle2, Clock, AlertCircle, TrendingUp, ChevronRight } from 'lucide-react';

type KPIStats = {
  assigned: number;
  inProgress: number;
  overdue: number;
  resolvedThisMonth: number;
};

type Issue = {
  id: string;
  title: string;
  location: string;
  category: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'REPORTED' | 'ASSIGNED' | 'IN_PROGRESS' | 'VERIFICATION' | 'RESOLVED' | 'REJECTED';
  affectedStudentsCount: number;
  createdAt: string;
  assignedDepartment?: { name?: string } | null;
};

type KPICard = {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  description: string;
  href?: string;
};

const categoryIcons: Record<string, string> = {
  WATER: '🚰',
  ELECTRICITY: '⚡',
  DORMITORY: '🏠',
  CLASSROOM: '📚',
  CAFETERIA: '🍽',
  ENVIRONMENT: '🌳',
  SECURITY: '🔒',
};

const priorityConfig: Record<string, { color: string; label: string }> = {
  LOW: { color: 'text-blue-500', label: 'Low' },
  MEDIUM: { color: 'text-amber-500', label: 'Medium' },
  HIGH: { color: 'text-orange-500', label: 'High' },
  CRITICAL: { color: 'text-red-500', label: '🔥 Critical' },
};

const subscribeToAuthToken = (onStoreChange: () => void) => {
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
};

const getAuthTokenSnapshot = () => localStorage.getItem('token');
const getServerAuthTokenSnapshot = () => null;

function KPICard({ card, loading, router }: { card: KPICard; loading: boolean; router: ReturnType<typeof useRouter> }) {
  const Icon = card.icon;

  return (
    <div 
      onClick={() => card.href && router.push(card.href)}
      className={`rounded-lg border border-border bg-card p-6 shadow-sm hover:shadow-md transition-all ${card.href ? 'cursor-pointer group hover:border-primary/50' : ''}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={`text-[13px] font-semibold text-muted-foreground ${card.href ? 'group-hover:text-primary transition-colors' : ''}`}>{card.label}</p>
          <p className="text-[12px] text-muted-foreground mt-1">{card.description}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.color}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
      <p className="mt-4 text-4xl font-bold text-foreground">
        {loading ? <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /> : card.value}
      </p>
    </div>
  );
}

function IssueCard({ issue, router }: { issue: Issue; router: ReturnType<typeof useRouter> }) {
  const icon = categoryIcons[issue.category] ?? '📌';
  const priority = priorityConfig[issue.priority];

  return (
    <div
      onClick={() => router.push(`/department/issues/${issue.id}`)}
      className="border-b border-border pb-4 last:border-b-0 last:pb-0 cursor-pointer p-3 -mx-3 hover:bg-secondary/40 rounded-lg transition-colors group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <span className="text-xl shrink-0">{icon}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary transition-colors">
              {issue.title}
            </p>
            <p className="text-[12px] text-muted-foreground mt-1">{issue.location}</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className={`text-[12px] font-semibold ${priority.color}`}>{priority.label}</span>
        <span className="text-[12px] font-semibold text-muted-foreground">
          {issue.affectedStudentsCount} students
        </span>
      </div>
    </div>
  );
}

export default function DepartmentDashboardPage() {
  const router = useRouter();
  const token = useSyncExternalStore(
    subscribeToAuthToken,
    getAuthTokenSnapshot,
    getServerAuthTokenSnapshot
  );

  useEffect(() => {
    if (!token) {
      router.push('/login');
    }
  }, [router, token]);

  const { data: stats, isLoading } = useQuery<KPIStats>({
    queryKey: ['department-stats', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues/department/stats', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          router.push('/login');
        }
        throw new Error('Failed to fetch stats');
      }

      return response.json();
    },
    enabled: !!token,
  });

  const { data: issues = [], isLoading: issuesLoading } = useQuery<Issue[]>({
    queryKey: ['department-issues', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch issues');
      }

      return response.json();
    },
    enabled: !!token,
  });

  const kpiCards: KPICard[] = [
    {
      label: 'Assigned Issues',
      value: stats?.assigned ?? 0,
      icon: CheckCircle2,
      color: 'bg-blue-500/80',
      description: 'Issues assigned to your department',
      href: '/department/issues?status=ASSIGNED',
    },
    {
      label: 'In Progress',
      value: stats?.inProgress ?? 0,
      icon: Clock,
      color: 'bg-amber-500/80',
      description: 'Currently being worked on',
      href: '/department/issues?status=IN_PROGRESS',
    },
    {
      label: 'Overdue Issues',
      value: stats?.overdue ?? 0,
      icon: AlertCircle,
      color: 'bg-red-500/80',
      description: 'In progress for more than 7 days',
      href: '/department/issues?status=IN_PROGRESS',
    },
    {
      label: 'Resolved This Month',
      value: stats?.resolvedThisMonth ?? 0,
      icon: TrendingUp,
      color: 'bg-green-500/80',
      description: 'Successfully completed issues',
      href: '/department/issues?status=RESOLVED',
    },
  ];

  const activeIssues = issues
    .filter(
      (issue) =>
        (issue.status === 'ASSIGNED' || issue.status === 'IN_PROGRESS') &&
        issue.affectedStudentsCount > 0
    )
    .sort((a, b) => b.affectedStudentsCount - a.affectedStudentsCount)
    .slice(0, 5);

  if (!token) return null;

  return (
    <>
      <Topbar title="Department Dashboard" subtitle="Overview of issues assigned to your department." />
      <div className="p-8 space-y-6">

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <KPICard key={card.label} card={card} loading={isLoading} router={router} />
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-foreground">Active Issues</h2>
          <p className="text-[13px] text-muted-foreground mt-1">Issues requiring immediate attention</p>
        </div>

        {issuesLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : activeIssues.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-8 text-center">
            <p className="text-[13px] font-semibold text-foreground">No active issues</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              All assigned issues are resolved or pending assignment
            </p>
          </div>
        ) : (
          <div className="space-y-0">
            {activeIssues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} router={router} />
            ))}
          </div>
        )}
      </div>
      </div>
    </>
  );
}
