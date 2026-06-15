'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  ThumbsUp,
  Loader2,
  ChevronRight,
} from 'lucide-react';

const statusConfig: Record<string, { label: string; class: string }> = {
  OPEN: { label: 'Open', class: 'badge-open' },
  IN_PROGRESS: { label: 'In Progress', class: 'badge-in-progress' },
  RESOLVED: { label: 'Resolved', class: 'badge-resolved' },
  CLOSED: { label: 'Closed', class: 'badge-closed' },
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

export default function AllIssuesPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) router.push('/login');
    else setToken(t);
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

  if (!token) return null;

  const total = issues?.length ?? 0;

  return (
    <>
      <Topbar title="All Issues" subtitle="Browse all reported campus issues" />

      <div className="p-6 space-y-6">
        {/* ── Header Row ── */}
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-foreground">Campus Issues</h2>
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
            <h3 className="text-[18px] font-bold text-foreground mb-2">No issues found</h3>
            <p className="text-[14px] text-muted-foreground max-w-xs">There are no issues to display at the moment.</p>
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
                  className={`flex items-center gap-4 px-5 py-4 hover:bg-secondary/50 transition-colors cursor-pointer group ${
                    index < issues.length - 1 ? 'border-b border-border' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0 text-[18px]">
                    {emoji}
                  </div>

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
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${priority.class}`}>
                      {priority.label}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${status.class}`}>
                      {status.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span className="text-[12px] font-medium">{issue.upvotes?.length ?? 0}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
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
