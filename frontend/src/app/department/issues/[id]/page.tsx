'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ImpactLevelBadge } from '@/components/issues/impact-indicator';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  AlertTriangle,
  Loader2,
  Send,
  CheckCircle2,
  Clock,
  type LucideIcon,
} from 'lucide-react';
import type { ImpactLevel } from '@smart-campus/shared';

type Issue = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'REPORTED' | 'ASSIGNED' | 'IN_PROGRESS' | 'VERIFICATION' | 'RESOLVED' | 'REJECTED';
  priority: string;
  location: string;
  affectedStudentsCount: number;
  impactLevel: ImpactLevel;
  createdAt: string;
  updatedAt: string;
  author: { name: string };
  imageUrl?: string;
  afterImageUrl?: string;
};

type WorkLog = {
  id: string;
  message: string;
  createdAt: string;
  staff: { id: string; name: string };
};

const STATUS_ORDER = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'VERIFICATION', 'RESOLVED'];

const STATUS_CONFIG: Record<string, { icon: LucideIcon; label: string; color: string }> = {
  REPORTED: { icon: AlertTriangle, label: 'Reported', color: 'text-blue-500' },
  ASSIGNED: { icon: User, label: 'Assigned', color: 'text-purple-500' },
  IN_PROGRESS: { icon: Clock, label: 'In Progress', color: 'text-amber-500' },
  VERIFICATION: { icon: Clock, label: 'Verification', color: 'text-teal-500' },
  RESOLVED: { icon: CheckCircle2, label: 'Resolved', color: 'text-emerald-500' },
};

const CATEGORY_EMOJI: Record<string, string> = {
  WATER: '🚰',
  ELECTRICITY: '⚡',
  DORMITORY: '🏠',
  CLASSROOM: '📚',
  CAFETERIA: '🍽',
  ENVIRONMENT: '🌳',
  SECURITY: '🔒',
};

function StatusTimeline({ currentStatus, onStatusChange, isUpdating }: { currentStatus: string; onStatusChange: (status: string) => void; isUpdating: boolean }) {
  const currentIndex = STATUS_ORDER.indexOf(currentStatus);

  const statusProgression: Record<string, string[]> = {
    REPORTED: ['ASSIGNED', 'REJECTED'],
    ASSIGNED: ['IN_PROGRESS', 'REJECTED'],
    IN_PROGRESS: ['VERIFICATION', 'REJECTED'],
    VERIFICATION: ['RESOLVED', 'IN_PROGRESS', 'REJECTED'],
    RESOLVED: [],
    REJECTED: [],
  };

  const nextStatuses = statusProgression[currentStatus] || [];

  return (
    <div className="rounded-lg border border-border bg-card p-6 shadow-sm space-y-4">
      <h3 className="text-[14px] font-semibold text-foreground">Progress Timeline</h3>
      <div className="space-y-3">
        {STATUS_ORDER.map((status, index) => {
          const config = STATUS_CONFIG[status];
          const Icon = config.icon;
          const isCompleted = index <= currentIndex;
          const isCurrent = status === currentStatus;

          return (
            <div key={status} className="flex items-center gap-3">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full flex-shrink-0 ${
                  isCompleted ? 'bg-emerald-500/20' : 'bg-secondary'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <div className="h-2 w-2 rounded-full bg-muted-foreground" />
                )}
              </div>
              <span
                className={`text-[13px] font-medium ${
                  isCurrent
                    ? 'text-foreground font-semibold'
                    : isCompleted
                      ? 'text-muted-foreground line-through'
                      : 'text-muted-foreground'
                }`}
              >
                {config.label}
              </span>
            </div>
          );
        })}
      </div>

      {nextStatuses.length > 0 && (
        <div className="pt-4 border-t border-border space-y-2">
          <p className="text-[11px] font-semibold uppercase text-muted-foreground">Next Actions</p>
          <div className="space-y-2">
            {nextStatuses.map((status) => (
              <button
                key={status}
                onClick={() => onStatusChange(status)}
                disabled={isUpdating}
                className={`w-full py-2 px-3 rounded-lg text-[12px] font-semibold transition-colors ${
                  status === 'REJECTED'
                    ? 'bg-red-500/20 text-red-700 hover:bg-red-500/30 disabled:opacity-50'
                    : 'bg-primary/20 text-primary hover:bg-primary/30 disabled:opacity-50'
                }`}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin inline mr-1" />
                    Updating...
                  </>
                ) : (
                  `→ ${STATUS_CONFIG[status]?.label || status}`
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {nextStatuses.length === 0 && currentStatus !== 'REPORTED' && (
        <div className="pt-4 border-t border-border">
          <p className="text-[11px] font-semibold text-emerald-600 bg-emerald-500/10 rounded-lg px-3 py-2">
            ✓ Final status reached
          </p>
        </div>
      )}
    </div>
  );
}

export default function DepartmentIssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [workLogMessage, setWorkLogMessage] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  const { data: issue, isLoading: issueLoading } = useQuery<Issue>({
    queryKey: ['department-issue', params.id],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch issue');
      return response.json();
    },
    enabled: !!token && !!params.id,
  });

  const { data: workLogs = [], isLoading: logsLoading } = useQuery<WorkLog[]>({
    queryKey: ['work-logs', params.id],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/work-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch work logs');
      return response.json();
    },
    enabled: !!token && !!params.id,
  });

  const addWorkLogMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/work-logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) throw new Error('Failed to add work log');
      return response.json();
    },
    onSuccess: () => {
      setWorkLogMessage('');
      queryClient.invalidateQueries({ queryKey: ['work-logs', params.id] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update status');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', params.id] });
    },
  });

  const uploadAfterPhotoMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/after-photo`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to upload photo');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', params.id] });
    },
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const formatFullDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (!token) return null;

  if (issueLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground">Issue not found</p>
          <Button onClick={() => router.back()} className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const categoryEmoji = CATEGORY_EMOJI[issue.category] || '📌';

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground p-0 hover:bg-transparent"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>

        {/* Issue Information */}
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">{categoryEmoji}</span>
                <h1 className="text-2xl font-bold text-foreground truncate">{issue.title}</h1>
              </div>
              <p className="text-[13px] text-muted-foreground flex items-center gap-1">
                <MapPin className="h-4 w-4" /> {issue.location}
              </p>
            </div>
            <ImpactLevelBadge impactLevel={issue.impactLevel} />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 pt-4 border-t border-border">
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Category</p>
              <p className="mt-1 text-[13px] font-medium text-foreground capitalize">
                {issue.category.toLowerCase()}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Reported By</p>
              <p className="mt-1 text-[13px] font-medium text-foreground">{issue.author.name}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Affected Students</p>
              <p className="mt-1 text-2xl font-bold text-primary">{issue.affectedStudentsCount}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">Reported Date</p>
              <p className="mt-1 text-[13px] font-medium text-foreground">
                {formatFullDate(issue.createdAt)}
              </p>
            </div>
          </div>

          {issue.description && (
            <div className="pt-4 border-t border-border">
              <p className="text-[11px] font-semibold uppercase text-muted-foreground mb-2">Description</p>
              <p className="text-[13px] text-foreground whitespace-pre-wrap">{issue.description}</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Status Timeline */}
          <div className="lg:col-span-1">
            <StatusTimeline
              currentStatus={issue.status}
              onStatusChange={(status) => updateStatusMutation.mutate(status)}
              isUpdating={updateStatusMutation.isPending}
            />
          </div>

          {/* Work Log */}
          <div className="lg:col-span-2 space-y-4">
            {/* Student Evidence / Before & After Photos */}
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <h3 className="text-[14px] font-semibold text-foreground mb-4">Verification Photos</h3>

              {issue.imageUrl || issue.afterImageUrl ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Before Photo */}
                    {issue.imageUrl && (
                      <div className="space-y-2">
                        <p className="text-[12px] font-semibold text-muted-foreground">Before</p>
                        <div className="rounded-lg overflow-hidden bg-secondary/30 aspect-video">
                          <img
                            src={issue.imageUrl}
                            alt="Before - Issue reported"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}

                    {/* After Photo */}
                    {issue.afterImageUrl ? (
                      <div className="space-y-2">
                        <p className="text-[12px] font-semibold text-muted-foreground">After</p>
                        <div className="rounded-lg overflow-hidden bg-secondary/30 aspect-video">
                          <img
                            src={issue.afterImageUrl}
                            alt="After - Issue resolved"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[12px] font-semibold text-muted-foreground">After</p>
                        <div className="rounded-lg border border-dashed border-border bg-secondary/30 aspect-video flex items-center justify-center flex-col gap-2">
                          <p className="text-[12px] text-muted-foreground">No after photo yet</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Upload After Photo */}
                  {!issue.afterImageUrl && issue.status !== 'RESOLVED' && (
                    <div className="pt-4 border-t border-border">
                      <label className="flex items-center gap-2 cursor-pointer px-4 py-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 hover:bg-primary/10 transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.currentTarget.files?.[0];
                            if (file) {
                              uploadAfterPhotoMutation.mutate(file);
                            }
                            e.currentTarget.value = '';
                          }}
                          disabled={uploadAfterPhotoMutation.isPending}
                          className="hidden"
                        />
                        {uploadAfterPhotoMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="text-[12px] font-semibold text-primary">Uploading...</span>
                          </>
                        ) : (
                          <>
                            <span className="text-lg">📷</span>
                            <span className="text-[12px] font-semibold text-primary">Upload after photo</span>
                          </>
                        )}
                      </label>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-8 text-center">
                  <p className="text-[13px] font-semibold text-foreground">No photos yet</p>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    Student hasn't uploaded before photo yet
                  </p>
                </div>
              )}
            </div>

            {/* Work Log Section */}
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm space-y-4">
              <h3 className="text-[14px] font-semibold text-foreground">Work Log</h3>

              {/* Add Work Log Form */}
              <div className="space-y-2">
                <textarea
                  value={workLogMessage}
                  onChange={(e) => setWorkLogMessage(e.target.value)}
                  placeholder="Add an update..."
                  className="w-full rounded-lg border border-input bg-background p-3 text-[13px] placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  rows={3}
                />
                <Button
                  onClick={() => addWorkLogMutation.mutate(workLogMessage)}
                  disabled={
                    !workLogMessage.trim() || addWorkLogMutation.isPending
                  }
                  className="flex items-center gap-2"
                  size="sm"
                >
                  {addWorkLogMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Post Update
                </Button>
              </div>

              {/* Work Log Entries */}
              <div className="space-y-4 pt-4 border-t border-border">
                {logsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : workLogs.length === 0 ? (
                  <p className="text-center text-[12px] text-muted-foreground py-4">
                    No updates yet. Add the first update.
                  </p>
                ) : (
                  workLogs.map((log) => (
                    <div key={log.id} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-[12px] font-semibold text-foreground">{log.staff.name}</p>
                        <p className="text-[11px] text-muted-foreground">{formatDate(log.createdAt)}</p>
                      </div>
                      <p className="text-[13px] text-muted-foreground">{log.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
