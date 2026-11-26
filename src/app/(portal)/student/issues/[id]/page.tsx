'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { AffectedAreasBreakdown } from '@/features/issues/components/affected-areas-breakdown';
import { ResolutionETA } from '@/features/issues/components/resolution-eta';
import { IssueComments } from '@/features/issues/components/detail/IssueComments';
import type { SystemEvent } from '@/features/issues/components/detail/types';
import { useIssueComments } from '@/features/issues/hooks/use-issue-comments';
import {
  StatusTimeline,
  buildIssueTimelineSteps,
  type TimelineEvent,
} from '@/features/issues/components/status-timeline';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatIssueTicketId, ISSUE_CATEGORY_EMOJI } from '@/lib/design-system';
import { getUserIdFromToken, useAuthToken } from '@/lib/use-auth-token';

import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  AlertTriangle,
  ThumbsUp,
  Loader2,
  Users,
} from 'lucide-react';

// Extracted Components
import { VerificationBanner } from '@/features/issues/components/student-detail/VerificationBanner';
import { AffectedStatus } from '@/features/issues/components/student-detail/AffectedStatus';
import { EvidenceGallery } from '@/features/issues/components/student-detail/EvidenceGallery';
import { MapPinInfo } from '@/features/issues/components/student-detail/MapPinInfo';
import { DepartmentInfo } from '@/features/issues/components/student-detail/DepartmentInfo';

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

  const issueId = typeof params.id === 'string' ? params.id : '';

  const {
    comments,
    sendMutation,
    deleteMutation,
    typingUsers,
    notifyTyping,
  } = useIssueComments({
    issueId,
    token,
    userId: userId ?? '',
    userRole: 'STUDENT',
    userName: 'Student', // Profile data takes a moment, but this is fine or we can pass profile?.name ?? 'Student'
  });

  useEffect(() => {
    if (token === null) {
      router.push('/login');
    }
  }, [router, token]);

  const { data: issue, isLoading, error } = useQuery({
    queryKey: ['issue', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          router.push('/login');
        }
        if (response.status === 404) {
          throw new Error('Issue not found');
        }
        throw new Error('Failed to fetch issue details');
      }
      return response.json();
    },
    enabled: !!token && !!issueId,
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
    enabled: !!token,
  });

  const { data: impact } = useQuery({
    queryKey: ['issue-impact', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/impact`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch impact data');
      return response.json();
    },
    enabled: !!token && !!issueId,
  });

  const { data: breakdown = [] } = useQuery({
    queryKey: ['issue-breakdown', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(
        `/api/issues/${issueId}/affected-breakdown`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error('Failed to fetch breakdown');
      return response.json();
    },
    enabled: !!token && !!issueId,
  });

  const { data: workLogs = [] } = useQuery<WorkLog[]>({
    queryKey: ['work-logs', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/work-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch department updates');
      }

      return response.json();
    },
    enabled: !!token && !!issueId,
  });

  const invalidateImpactQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['issue', issueId] });
    queryClient.invalidateQueries({ queryKey: ['issue-impact', issueId] });
    queryClient.invalidateQueries({ queryKey: ['issue-breakdown', issueId] });
    queryClient.invalidateQueries({ queryKey: ['issues'] });
  };

  const upvoteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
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

  const mediaList = useMemo(() => {
    if (!issue?.images || issue.images.length === 0) return [];
    return issue.images.map((img: { secure_url: string }) => ({
      url: img.secure_url,
      type: 'image' as const,
    }));
  }, [issue]);

  const beforeImage = useMemo(() => {
    return issue?.images?.[0]?.secure_url ?? '';
  }, [issue]);

  const commentSystemEvents = useMemo<SystemEvent[]>(() => {
    if (!issue) return [];
    const events: SystemEvent[] = [];

    events.push({
      id: 'sys-created',
      createdAt: issue.createdAt,
      icon: 'create',
      message: 'Issue reported',
      subtext: issue.author?.name,
    });

    if (['ASSIGNED', 'IN_PROGRESS', 'VERIFICATION', 'RESOLVED'].includes(issue.status)) {
      events.push({
        id: 'sys-assigned',
        createdAt: issue.updatedAt,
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

    if (issue.assignedDepartment) {
      events.push({
        id: 'sys-dept',
        createdAt: issue.updatedAt,
        icon: 'assign-dept',
        message: `Issue assigned to ${issue.assignedDepartment.name}`,
      });
    }

    if (issue.assignedStaff) {
      events.push({
        id: 'sys-staff',
        createdAt: issue.updatedAt,
        icon: 'assign-staff',
        message: `${issue.assignedStaff.name} assigned to this issue`,
      });
    }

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

  if (!token) return null;

  const isStudent = profile?.role === 'STUDENT';
  const isAffected = impact?.isAffected ?? issue?.isAffected ?? false;
  const affectedStudentsCount = impact?.affectedStudentsCount ?? issue?.affectedStudentsCount ?? 0;
  const supportVotesCount = impact?.supportVotesCount ?? issue?.supportVotesCount ?? issue?.upvotes?.length ?? 0;
  const hasUpvoted = issue?.upvotes?.some((u: { userId: string }) => u.userId === userId);

  const timelineSteps = issue ? buildIssueTimelineSteps(issue) : [];
  const timelineEvents: TimelineEvent[] = workLogs.map((log) => ({
    id: log.id,
    message: log.message,
    timestamp: formatDate(log.createdAt),
    actor: log.staff.name,
  }));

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
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">

            {/* Left Column - Content details & Verification Banner */}
            <div className="space-y-6">
              
              {/* Verification Banner */}
              {issue.status === 'VERIFICATION' && issue.authorId === userId && (
                <VerificationBanner issueId={issueId} token={token} />
              )}

              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
                <div className="border-b border-border p-6">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary text-2xl">
                        {ISSUE_CATEGORY_EMOJI[issue.category as keyof typeof ISSUE_CATEGORY_EMOJI] ?? '📋'}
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
                </div>

                {/* Description Area */}
                <div className="p-6">
                  <h3 className="text-[15px] font-semibold text-foreground mb-3">Description</h3>
                  <div className="text-[14px] leading-relaxed text-muted-foreground whitespace-pre-wrap bg-secondary/20 p-4 rounded-lg border border-border/50">
                    {issue.description}
                  </div>
                </div>

                <EvidenceGallery
                  mediaList={mediaList}
                  afterImageUrl={issue.afterImageUrl}
                  beforeImage={beforeImage}
                />

              </div>

              {isStudent && (
                <AffectedStatus
                  issueId={issueId}
                  token={token}
                  isAffected={isAffected}
                />
              )}

              <AffectedAreasBreakdown items={breakdown} />
            </div>

            {/* Right Column - Sidebar: Comments first, then metadata */}
            <div className="space-y-6">
              <IssueComments
                comments={comments}
                systemEvents={commentSystemEvents}
                permissions={{ canComment: true, canViewInternalNotes: false }}
                currentUserId={userId ?? ''}
                typingUsers={typingUsers}
                isSending={sendMutation.isPending}
                isDeleting={deleteMutation.isPending}
                onSendComment={(content, imageUrl, isInternal) =>
                  sendMutation.mutate({ content, imageUrl, isInternal })
                }
                onDeleteComment={(commentId) => deleteMutation.mutate(commentId)}
                onTyping={notifyTyping}
                onUploadImage={async (file) => {
                  const formData = new FormData();
                  formData.append('file', file);
                  const response = await fetchWithAuth('/api/issues/upload', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` },
                    body: formData,
                  });
                  if (!response.ok) throw new Error('Failed to upload image');
                  const data = await response.json();
                  if (Array.isArray(data) && data.length > 0 && data[0].url) {
                    return data[0].url;
                  }
                  throw new Error('Invalid upload response');
                }}
              />
              <StatusTimeline steps={timelineSteps} events={timelineEvents} />
              <ResolutionETA status={issue.status} priority={issue.priority} createdAt={issue.createdAt} />

              <MapPinInfo
                latitude={issue.latitude}
                longitude={issue.longitude}
                location={issue.location}
              />

              <DepartmentInfo
                assignedDepartment={issue.assignedDepartment}
                assignedStaff={issue.assignedStaff}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
