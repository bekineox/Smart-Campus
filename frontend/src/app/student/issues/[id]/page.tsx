'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ImpactIndicator } from '@/components/issues/impact-indicator';
import { AffectedAreasBreakdown } from '@/components/issues/affected-areas-breakdown';
import IssueComments, { type SystemEvent } from '@/components/issues/issue-comments';
import {
  StatusTimeline,
  buildIssueTimelineSteps,
  type TimelineEvent,
} from '@/components/issues/status-timeline';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatIssueTicketId, ISSUE_CATEGORY_EMOJI } from '@/lib/design-system';
import { getUserIdFromToken, useAuthToken } from '@/lib/use-auth-token';
import type { ImpactLevel } from '@smart-campus/shared';
import {
  ProgressBar,
} from '@/components/issues/progress-bar';
import { ResolutionETA } from '@/components/issues/resolution-eta';
import { ActivityFeed, type ActivityEvent } from '@/components/issues/activity-feed';
import { AttachmentsSection } from '@/components/issues/attachments-section';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  AlertTriangle,
  ThumbsUp,
  Loader2,
  Image as ImageIcon,
  Building2,
  HelpCircle,
  Star,
  Users,
  Mail,
  Phone,
  Clock,
} from 'lucide-react';

const priorityConfig: Record<string, { label: string; class: string }> = {
  CRITICAL: { label: 'Critical', class: 'badge-critical' },
  HIGH: { label: 'High', class: 'badge-high' },
  MEDIUM: { label: 'Medium', class: 'badge-medium' },
  LOW: { label: 'Low', class: 'badge-low' },
};

type WorkLog = {
  id: string;
  message: string;
  createdAt: string;
  staff: { id: string; name: string };
};

export default function IssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const token = useAuthToken();
  const userId = useMemo(() => getUserIdFromToken(token), [token]);

  // Verification states
  const [showReasonForm, setShowReasonForm] = useState(false);
  const [reason, setReason] = useState('');
  const [rating, setRating] = useState(5);
  const [resolutionFeedback, setResolutionFeedback] = useState('');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');
  const [showAffectedForm, setShowAffectedForm] = useState(false);

  useEffect(() => {
    if (token === null) {
      router.push('/login');
    }
  }, [router, token]);

  const { data: issue, isLoading, error } = useQuery({
    queryKey: ['issue', params.id],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          router.push('/login');
        }
        if (response.status === 404) {
          throw new Error('Issue not found');
        }
        throw new Error('Failed to fetch issue details');
      }
      return response.json();
    },
    enabled: !!token && !!params.id,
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

  const { data: impact } = useQuery({
    queryKey: ['issue-impact', params.id],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/impact`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch impact data');
      return response.json();
    },
    enabled: !!token && !!params.id,
  });

  const { data: breakdown = [] } = useQuery({
    queryKey: ['issue-breakdown', params.id],
    queryFn: async () => {
      const response = await fetch(
        `http://localhost:3001/api/issues/${params.id}/affected-breakdown`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error('Failed to fetch breakdown');
      return response.json();
    },
    enabled: !!token && !!params.id,
  });

  const { data: workLogs = [] } = useQuery<WorkLog[]>({
    queryKey: ['work-logs', params.id],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/work-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch department updates');
      }

      return response.json();
    },
    enabled: !!token && !!params.id,
  });

  const invalidateImpactQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['issue', params.id] });
    queryClient.invalidateQueries({ queryKey: ['issue-impact', params.id] });
    queryClient.invalidateQueries({ queryKey: ['issue-breakdown', params.id] });
    queryClient.invalidateQueries({ queryKey: ['issues'] });
  };

  const upvoteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/upvote`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to toggle upvote');
      return response.json();
    },
    onSuccess: () => {
      invalidateImpactQueries();
    },
  });

  const markAffectedMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/affected`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          building: building.trim() || undefined,
          floor: floor.trim() || undefined,
        }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to mark as affected');
      }
      return response.json();
    },
    onSuccess: () => {
      setShowAffectedForm(false);
      setBuilding('');
      setFloor('');
      invalidateImpactQueries();
    },
  });

  const removeAffectedMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/affected`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to remove affected status');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateImpactQueries();
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: { resolved: boolean; reason?: string; rating?: number; feedback?: string }) => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to verify issue');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', params.id] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setShowReasonForm(false);
      setReason('');
    },
  });

  if (!token) return null;

  const isStudent = profile?.role === 'STUDENT';
  const isAffected = impact?.isAffected ?? issue?.isAffected ?? false;
  const affectedStudentsCount = impact?.affectedStudentsCount ?? issue?.affectedStudentsCount ?? 0;
  const supportVotesCount = impact?.supportVotesCount ?? issue?.supportVotesCount ?? issue?.upvotes?.length ?? 0;
  const impactLevel = (impact?.impactLevel ?? issue?.impactLevel ?? 'LOW') as ImpactLevel;
  const hasUpvoted = issue?.upvotes?.some((u: { userId: string }) => u.userId === userId);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    }) +
    ' · ' +
    new Date(dateString).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });

  const timelineSteps = issue ? buildIssueTimelineSteps(issue) : [];
  const timelineEvents: TimelineEvent[] = workLogs.map((log) => ({
    id: log.id,
    message: log.message,
    timestamp: formatDate(log.createdAt),
    actor: log.staff.name,
  }));

  const mediaList = useMemo(() => {
    if (!issue?.imageUrl) return [];
    try {
      if (issue.imageUrl.startsWith('[') || issue.imageUrl.startsWith('{')) {
        return JSON.parse(issue.imageUrl) as Array<{ url: string; type: 'image' | 'video' }>;
      }
      return [{ url: issue.imageUrl, type: 'image' as const }];
    } catch {
      return [{ url: issue.imageUrl, type: 'image' as const }];
    }
  }, [issue?.imageUrl]);

  const activityEvents = useMemo<ActivityEvent[]>(() => {
    if (!issue) return [];
    const events: ActivityEvent[] = [];

    events.push({
      id: 'created',
      icon: 'circle',
      title: 'Issue Reported',
      description: 'Issue was submitted by the student.',
      timestamp: formatDate(issue.createdAt),
      actor: issue.author?.name,
    });

    if (issue.assignedDepartment) {
      events.push({
        id: 'assigned-dept',
        icon: 'building',
        title: 'Assigned to Department',
        description: `Routed to ${issue.assignedDepartment.name}.`,
        timestamp: formatDate(issue.updatedAt),
      });
    }

    if (issue.assignedStaff) {
      events.push({
        id: 'assigned-staff',
        icon: 'user',
        title: 'Technician Assigned',
        description: `${issue.assignedStaff.name} has been assigned to this issue.`,
        timestamp: formatDate(issue.updatedAt),
      });
    }

    workLogs.forEach((log) => {
      events.push({
        id: log.id,
        icon: 'message',
        title: 'Department Update',
        description: log.message,
        timestamp: formatDate(log.createdAt),
        actor: log.staff.name,
      });
    });

    return events;
  }, [issue, workLogs]);

  const commentSystemEvents = useMemo<SystemEvent[]>(() => {
    if (!issue) return [];
    const events: SystemEvent[] = [];

    // Issue created
    events.push({
      id: 'sys-created',
      createdAt: issue.createdAt,
      icon: 'create',
      message: 'Issue reported',
      subtext: issue.author?.name,
    });

    // Status transitions (derived from current status)
    if (['ASSIGNED', 'IN_PROGRESS', 'VERIFICATION', 'RESOLVED'].includes(issue.status)) {
      events.push({
        id: 'sys-assigned',
        createdAt: issue.updatedAt, // approximate
        icon: 'status',
        message: 'Status changed to Assigned',
      });
    }
    if (['IN_PROGRESS', 'VERIFICATION', 'RESOLVED'].includes(issue.status)) {
      events.push({
        id: 'sys-in-progress',
        createdAt: issue.updatedAt,
        icon: 'status',
        message: 'Status changed to In Progress',
      });
    }
    if (['VERIFICATION', 'RESOLVED'].includes(issue.status)) {
      events.push({
        id: 'sys-verification',
        createdAt: issue.updatedAt,
        icon: 'verify',
        message: 'Status changed to Verification',
      });
    }
    if (issue.status === 'RESOLVED') {
      events.push({
        id: 'sys-resolved',
        createdAt: issue.updatedAt,
        icon: 'resolve',
        message: 'Issue resolved',
      });
    }

    // Department assignment
    if (issue.assignedDepartment) {
      events.push({
        id: 'sys-dept',
        createdAt: issue.updatedAt,
        icon: 'assign-dept',
        message: `Issue assigned to ${issue.assignedDepartment.name}`,
      });
    }

    // Staff assignment
    if (issue.assignedStaff) {
      events.push({
        id: 'sys-staff',
        createdAt: issue.updatedAt,
        icon: 'assign-staff',
        message: `${issue.assignedStaff.name} assigned to this issue`,
      });
    }

    // Work logs as system events
    workLogs.forEach((log) => {
      events.push({
        id: `sys-log-${log.id}`,
        createdAt: log.createdAt,
        icon: 'worklog',
        message: log.message,
        subtext: log.staff.name,
      });
    });

    return events;
  }, [issue, workLogs]);

  return (
    <div className="min-h-screen bg-background pb-12">
      <Topbar title="Issue Details" subtitle="View complete details of this report" />

      <div className="space-y-6 p-6">
        <Button 
          variant="ghost" 
          onClick={() => router.back()} 
          className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors p-0 hover:bg-transparent"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border border-border rounded-xl">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading issue details...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-24 text-center bg-card border border-border rounded-xl">
            <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
            <h3 className="text-[18px] font-bold text-foreground mb-2">Oops!</h3>
            <p className="text-[14px] text-muted-foreground mb-6 max-w-xs">{(error as Error).message}</p>
            <Button onClick={() => router.back()} className="rounded-lg">Go Back</Button>
          </div>
        ) : issue ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column (2/3 width) - Content details & Verification Banner */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Verification Banner */}
              {issue.status === 'VERIFICATION' && issue.authorId === userId && (
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 space-y-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                      <HelpCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-bold text-foreground">Has your issue been resolved?</h3>
                      <p className="text-[13px] text-muted-foreground mt-1">
                        The maintenance department has marked this issue as fixed. Please verify if it is working.
                      </p>
                    </div>
                  </div>

                  {!showReasonForm ? (
                    <div className="pl-13 space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-semibold text-muted-foreground">Rate your satisfaction</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setRating(star)}
                              className="text-amber-400 hover:scale-110 transition-transform duration-200 cursor-pointer"
                            >
                              <Star
                                className="h-5 w-5"
                                fill={rating >= star ? 'currentColor' : 'none'}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-semibold text-muted-foreground">Feedback explanation (optional)</span>
                        <input
                          type="text"
                          value={resolutionFeedback}
                          onChange={(e) => setResolutionFeedback(e.target.value)}
                          placeholder="e.g. Problem solved quickly."
                          className="w-full max-w-md h-9 px-3 rounded-lg border border-input bg-card text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
                        />
                      </div>

                      <div className="flex gap-3">
                        <Button 
                          onClick={() => verifyMutation.mutate({ resolved: true, rating, feedback: resolutionFeedback })}
                          disabled={verifyMutation.isPending}
                          className="h-9 rounded-lg px-4 text-[13px] font-semibold"
                        >
                          {verifyMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                          Yes, Resolved
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => setShowReasonForm(true)}
                          className="h-9 rounded-lg px-4 text-[13px] font-semibold border-border hover:bg-secondary cursor-pointer"
                        >
                          No, Still Broken
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="pl-13 space-y-3 max-w-md">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold text-muted-foreground">Reason / Feedback</label>
                        <textarea
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g. Water is still unavailable."
                          className="w-full min-h-[80px] p-3 rounded-lg border border-input bg-card text-[13px] focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                          required
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => {
                            if (!reason.trim()) return;
                            verifyMutation.mutate({ resolved: false, reason });
                          }}
                          disabled={!reason.trim() || verifyMutation.isPending}
                          className="h-8 rounded-lg px-3 text-[12px] font-semibold"
                        >
                          {verifyMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                          Submit Feedback
                        </Button>
                        <Button 
                          variant="ghost"
                          onClick={() => setShowReasonForm(false)}
                          className="h-8 rounded-lg px-3 text-[12px]"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
                <div className="border-b border-border p-6">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary text-2xl">
                        {ISSUE_CATEGORY_EMOJI[issue.category] ?? '📋'}
                      </div>
                      <div>
                        <p className="font-mono text-[12px] font-medium text-muted-foreground">
                          {formatIssueTicketId(issue.id, issue.category)}
                        </p>
                        <h1 className="text-[20px] font-bold text-foreground">{issue.title}</h1>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1.5 text-[12px] font-bold uppercase tracking-wider ${priorityConfig[issue.priority]?.class || 'bg-secondary'}`}
                      >
                        {priorityConfig[issue.priority]?.label || issue.priority}
                      </span>
                      <StatusBadge status={issue.status} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-y-3 gap-x-4 rounded-lg bg-secondary/40 p-3 text-[13px] text-secondary-foreground">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      <span className="font-medium">{issue.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span className="font-medium">{issue.author?.name || 'Unknown User'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" aria-hidden="true" />
                      <time className="font-mono font-medium">{formatDate(issue.createdAt)}</time>
                    </div>
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1.5 text-[12px] font-bold text-rose-600">
                        <Users className="h-3.5 w-3.5" />
                        {affectedStudentsCount} Affected
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => upvoteMutation.mutate()}
                        disabled={upvoteMutation.isPending}
                        className={`flex h-8 items-center gap-2 rounded-full px-3 font-medium ${
                          hasUpvoted
                            ? 'bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary'
                            : 'text-muted-foreground hover:bg-primary/10 hover:text-primary'
                        }`}
                      >
                        {upvoteMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ThumbsUp className={`h-4 w-4 ${hasUpvoted ? 'fill-current' : ''}`} />
                        )}
                        <span>{supportVotesCount} Votes</span>
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <ProgressBar status={issue.status} />
                  </div>
                </div>

                {/* Description Area */}
                <div className="p-6">
                  <h3 className="text-[15px] font-semibold text-foreground mb-3">Description</h3>
                  <div className="text-[14px] leading-relaxed text-muted-foreground whitespace-pre-wrap bg-secondary/20 p-4 rounded-lg border border-border/50">
                    {issue.description}
                  </div>
                </div>

                {/* Evidence Gallery */}
                {issue.imageUrl && (() => {
                  let mediaList: Array<{ url: string; type: 'image' | 'video' }> = [];
                  try {
                    if (issue.imageUrl.startsWith('[') || issue.imageUrl.startsWith('{')) {
                      mediaList = JSON.parse(issue.imageUrl);
                    } else {
                      mediaList = [{ url: issue.imageUrl, type: 'image' }];
                    }
                  } catch {
                    mediaList = [{ url: issue.imageUrl, type: 'image' }];
                  }

                  if (mediaList.length === 0) return null;

                  return (
                    <div className="p-6 pt-0 border-t border-border mt-6">
                      <h3 className="text-[15px] font-semibold text-foreground mb-4 pt-6">Evidence Gallery</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {mediaList.map((media, index) => (
                          <div key={index} className="rounded-lg overflow-hidden border border-border bg-black/5 relative flex items-center justify-center min-h-[250px] max-h-[400px]">
                            {media.type === 'video' ? (
                              <video 
                                src={media.url} 
                                controls 
                                className="w-full h-full max-h-[400px] object-contain"
                              />
                            ) : (
                              <>
                                <img 
                                  src={media.url} 
                                  alt={`Evidence ${index + 1}`} 
                                  className="w-full h-full max-h-[400px] object-contain"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                    if (target.nextElementSibling) {
                                      target.nextElementSibling.classList.remove('hidden');
                                    }
                                  }}
                                />
                                <div className="hidden absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/50">
                                  <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                                  <p className="text-[12px] font-medium">Failed to load media</p>
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Before & After Comparison */}
                {issue.afterImageUrl && (() => {
                  let beforeImage = '';
                  try {
                    if (issue.imageUrl) {
                      if (issue.imageUrl.startsWith('[') || issue.imageUrl.startsWith('{')) {
                        const mediaList = JSON.parse(issue.imageUrl);
                        beforeImage = mediaList.find((m: any) => m.type === 'image')?.url || '';
                      } else {
                        beforeImage = issue.imageUrl;
                      }
                    }
                  } catch {
                    beforeImage = issue.imageUrl || '';
                  }

                  return (
                    <div className="p-6 pt-0 border-t border-border mt-6">
                      <h3 className="text-[15px] font-semibold text-foreground mb-4 pt-6 flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-primary" /> Before & After Photos
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Before */}
                        <div className="group relative rounded-xl overflow-hidden border border-border bg-card shadow-sm transition-all duration-300 hover:shadow-md">
                          <div className="aspect-video relative overflow-hidden bg-black/5 flex items-center justify-center">
                            {beforeImage ? (
                              <img 
                                src={beforeImage} 
                                alt="Before" 
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  if (target.nextElementSibling) {
                                    target.nextElementSibling.classList.remove('hidden');
                                  }
                                }}
                              />
                            ) : null}
                            <div className="hidden absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/50">
                              <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                              <p className="text-[12px] font-medium">Failed to load media</p>
                            </div>
                            {!beforeImage && (
                              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/30">
                                <ImageIcon className="w-8 h-8 mb-1 opacity-30" />
                                <p className="text-[12px] font-medium">No before image reported</p>
                              </div>
                            )}
                            <div className="absolute top-3 left-3 bg-rose-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm uppercase tracking-wider">
                              Before
                            </div>
                          </div>
                          <div className="p-4 border-t border-border/50 bg-secondary/5">
                            <p className="text-[13px] font-medium text-secondary-foreground font-semibold">Reported issue condition</p>
                          </div>
                        </div>

                        {/* After */}
                        <div className="group relative rounded-xl overflow-hidden border border-emerald-500/30 bg-card shadow-sm transition-all duration-300 hover:shadow-md hover:border-emerald-500/50">
                          <div className="aspect-video relative overflow-hidden bg-black/5 flex items-center justify-center">
                            <img 
                              src={issue.afterImageUrl} 
                              alt="After" 
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                if (target.nextElementSibling) {
                                  target.nextElementSibling.classList.remove('hidden');
                                }
                              }}
                            />
                            <div className="hidden absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/50">
                              <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                              <p className="text-[12px] font-medium">Failed to load media</p>
                            </div>
                            <div className="absolute top-3 left-3 bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm uppercase tracking-wider">
                              After
                            </div>
                          </div>
                          <div className="p-4 border-t border-emerald-500/20 bg-emerald-500/5">
                            <p className="text-[13px] font-medium text-emerald-700 dark:text-emerald-400 font-semibold">Resolved & repaired condition</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

              </div>

              {isStudent && (
                <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="text-[15px] font-bold text-foreground">Are you affected?</h3>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    Mark yourself as affected to help departments understand real campus impact.
                  </p>

                  {!isAffected ? (
                    <div className="mt-4 space-y-4">
                      {!showAffectedForm ? (
                        <Button
                          onClick={() => setShowAffectedForm(true)}
                          className="h-10 rounded-lg text-[13px] font-semibold"
                        >
                          I Am Affected
                        </Button>
                      ) : (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <Label className="text-[12px]">Building (optional)</Label>
                              <Input
                                placeholder="e.g. Dormitory C"
                                value={building}
                                onChange={(e) => setBuilding(e.target.value)}
                                className="h-9"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[12px]">Floor (optional)</Label>
                              <Input
                                placeholder="e.g. 1"
                                value={floor}
                                onChange={(e) => setFloor(e.target.value)}
                                className="h-9"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => markAffectedMutation.mutate()}
                              disabled={markAffectedMutation.isPending}
                              className="h-9 rounded-lg text-[13px] font-semibold"
                            >
                              {markAffectedMutation.isPending ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              ) : null}
                              Confirm I Am Affected
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setShowAffectedForm(false)}
                              className="h-9 rounded-lg text-[13px]"
                            >
                              Cancel
                            </Button>
                          </div>
                          {markAffectedMutation.isError && (
                            <p className="text-[12px] text-destructive">
                              {(markAffectedMutation.error as Error).message}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      <p className="text-[13px] font-medium text-emerald-600 dark:text-emerald-400">
                        You have marked yourself as affected for this issue.
                      </p>
                      <Button
                        variant="outline"
                        onClick={() => removeAffectedMutation.mutate()}
                        disabled={removeAffectedMutation.isPending}
                        className="h-9 rounded-lg border-border text-[13px] font-semibold"
                      >
                        {removeAffectedMutation.isPending ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        Remove My Affected Status
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <AffectedAreasBreakdown items={breakdown} />
              <IssueComments issueId={params.id as string} systemEvents={commentSystemEvents} />
            </div>

            {/* Right Column (1/3 width) - Status Timeline Widget */}
            <div className="space-y-6">
              <StatusTimeline steps={timelineSteps} events={timelineEvents} />

              {issue.assignedDepartment && (
                <div className="rounded-xl border border-border bg-card p-5 shadow-card">
                  <div className="mb-4 flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    <h3 className="text-[16px] font-bold text-foreground">Department</h3>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[12px] text-muted-foreground">Department</p>
                        <p className="text-[14px] font-semibold text-foreground">{issue.assignedDepartment.name}</p>
                      </div>
                    </div>
                    {issue.assignedStaff && (
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 text-[12px] font-bold">
                          {issue.assignedStaff.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[12px] text-muted-foreground">Assigned Staff</p>
                          <p className="text-[14px] font-semibold text-foreground">{issue.assignedStaff.name}</p>
                        </div>
                      </div>
                    )}
                    {issue.assignedStaff?.email ? (
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                          <Mail className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-[12px] text-muted-foreground">Contact</p>
                          <p className="text-[14px] font-semibold text-foreground">{issue.assignedStaff.email}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                          <Phone className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-[12px] text-muted-foreground">Contact Extension</p>
                          <p className="text-[14px] font-semibold text-muted-foreground">Not available</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                        <Clock className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[12px] text-muted-foreground">Estimated Resolution</p>
                        <p className="text-[14px] font-semibold text-foreground">
                          {issue.status === 'REPORTED' || issue.status === 'ASSIGNED'
                            ? 'No ETA available'
                            : issue.status === 'IN_PROGRESS'
                            ? 'Today 5:00 PM'
                            : issue.status === 'VERIFICATION'
                            ? 'Awaiting confirmation'
                            : 'Resolved'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <ResolutionETA status={issue.status} />
              <ActivityFeed events={activityEvents} />
              <AttachmentsSection media={mediaList} />
            </div>

          </div>
        ) : null}
      </div>
    </div>
  );
}
