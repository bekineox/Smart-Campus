'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ImpactLevelBadge } from '@/components/issues/impact-indicator';
import IssueComments, { type SystemEvent } from '@/components/issues/issue-comments';
import { useAuthToken } from '@/lib/use-auth-token';
import { ProgressBar } from '@/components/issues/progress-bar';
import { ResolutionETA } from '@/components/issues/resolution-eta';
import { ActivityFeed, type ActivityEvent } from '@/components/issues/activity-feed';
import { AttachmentsSection } from '@/components/issues/attachments-section';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Send,
  Star,
  Upload,
  User,
  Video,
  Building2,
  Phone,
  Mail,
} from 'lucide-react';
import type { ImpactLevel } from '@smart-campus/shared';

type IssueStatus =
  | 'REPORTED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'VERIFICATION'
  | 'RESOLVED'
  | 'REJECTED';

type Issue = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: IssueStatus;
  location: string;
  affectedStudentsCount: number;
  impactLevel: ImpactLevel;
  createdAt: string;
  updatedAt: string;
  author: { name?: string } | null;
  assignedDepartment?: { name?: string } | null;
  assignedStaffId?: string | null;
  assignedStaff?: { id: string; name: string; email: string } | null;
  imageUrl?: string | null;
  afterImageUrl?: string | null;
  internalNotes?: string | null;
  resolutionFeedback?: string | null;
  rating?: number | null;
};

type WorkLog = {
  id: string;
  message: string;
  createdAt: string;
  staff: { id: string; name: string };
};

type EvidenceMedia = {
  url: string;
  type: 'image' | 'video';
};

const TIMELINE_STEPS: Array<{ status: IssueStatus; label: string }> = [
  { status: 'REPORTED', label: 'Reported' },
  { status: 'ASSIGNED', label: 'Assigned' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'VERIFICATION', label: 'Verification' },
  { status: 'RESOLVED', label: 'Resolved' },
];

const STATUS_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  REPORTED: ['ASSIGNED', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['VERIFICATION'],
  VERIFICATION: [],
  RESOLVED: [],
  REJECTED: [],
};

function parseEvidenceMedia(value?: string | null): EvidenceMedia[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value) as unknown;
    const entries = Array.isArray(parsed) ? parsed : [parsed];

    return entries
      .map((entry): EvidenceMedia | null => {
        if (typeof entry === 'string') {
          return { url: entry, type: 'image' };
        }

        if (
          entry &&
          typeof entry === 'object' &&
          'url' in entry &&
          typeof entry.url === 'string'
        ) {
          const type = 'type' in entry && entry.type === 'video' ? 'video' : 'image';
          return { url: entry.url, type };
        }

        return null;
      })
      .filter((entry): entry is EvidenceMedia => Boolean(entry));
  } catch {
    return [{ url: value, type: 'image' }];
  }
}

function formatCategory(category: string) {
  return category.replaceAll('_', ' ').toLowerCase();
}

function formatTime(dateString: string) {
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDateTime(dateString: string) {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function IssueTimeline({
  status,
  isUpdating,
  hasPhoto,
  onStatusChange,
}: {
  status: IssueStatus;
  isUpdating: boolean;
  hasPhoto?: boolean;
  onStatusChange: (status: IssueStatus) => void;
}) {
  const currentIndex = TIMELINE_STEPS.findIndex((step) => step.status === status);
  const nextStatuses = STATUS_TRANSITIONS[status] ?? [];

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-foreground">Timeline</h2>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          {status.replaceAll('_', ' ').toLowerCase()}
        </span>
      </div>

      <ol className="space-y-4">
        {TIMELINE_STEPS.map((step, index) => {
          const isCompleted = currentIndex >= index;
          const isCurrent = status === step.status;

          return (
            <li key={step.status} className="flex items-center gap-3">
              {isCompleted ? (
                <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-600" />
              ) : (
                <Circle className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
              )}
              <span
                className={`text-[14px] font-medium ${
                  isCurrent || isCompleted ? 'text-foreground' : 'text-muted-foreground'
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {nextStatuses.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase text-muted-foreground">
            Next Action
          </p>
          <div className="flex flex-col gap-2">
            {nextStatuses.map((nextStatus) => {
              const needsPhoto = nextStatus === 'VERIFICATION' && !hasPhoto;
              return (
                <div key={nextStatus} className="flex flex-col gap-1 w-full">
                  <Button
                    variant={nextStatus === 'REJECTED' ? 'outline' : 'default'}
                    size="sm"
                    onClick={() => onStatusChange(nextStatus)}
                    disabled={isUpdating || needsPhoto}
                    className="justify-start text-[12px] font-semibold w-full"
                  >
                    {isUpdating ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                    Mark as {nextStatus.replaceAll('_', ' ').toLowerCase()}
                  </Button>
                  {needsPhoto && (
                    <p className="text-[10px] text-amber-600 font-medium">⚠️ Completion photo required</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function EvidenceCard({ media, index }: { media: EvidenceMedia; index: number }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-secondary/20">
      <div className="flex aspect-video items-center justify-center bg-black/5">
        {media.type === 'video' ? (
          <video src={media.url} controls className="h-full w-full object-contain" />
        ) : (
          <img
            src={media.url}
            alt={`Student evidence photo ${index + 1}`}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <figcaption className="flex items-center gap-2 px-3 py-2 text-[12px] font-semibold text-muted-foreground">
        {media.type === 'video' ? <Video className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}
        {media.type === 'video' ? `Video ${index + 1}` : `Photo ${index + 1}`}
      </figcaption>
    </figure>
  );
}

export default function DepartmentIssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const token = useAuthToken();
  const issueId = typeof params.id === 'string' ? params.id : '';
  const [workLogMessage, setWorkLogMessage] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (token === null) {
      router.push('/login');
    }
  }, [router, token]);

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetch('http://localhost:3001/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
    enabled: !!token,
  });

  const isManager = userProfile?.isManager ?? false;

  const { data: staffMembers = [] } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ['department-staff', token],
    queryFn: async () => {
      const response = await fetch('http://localhost:3001/api/users/department-staff', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch department staff');
      return response.json();
    },
    enabled: Boolean(token && isManager),
  });

  const assignTechnicianMutation = useMutation({
    mutationFn: async (staffId: string) => {
      const response = await fetch(`http://localhost:3001/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ assignedStaffId: staffId || null }),
      });

      if (!response.ok) {
        throw new Error('Failed to assign technician');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
    },
  });

  const { data: issue, isLoading: issueLoading } = useQuery<Issue>({
    queryKey: ['department-issue', issueId],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${issueId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch issue');
      }

      return response.json();
    },
    enabled: Boolean(token && issueId),
  });

  const { data: workLogs = [], isLoading: logsLoading } = useQuery<WorkLog[]>({
    queryKey: ['work-logs', issueId],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${issueId}/work-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch work logs');
      }

      return response.json();
    },
    enabled: Boolean(token && issueId),
  });

  const addWorkLogMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch(`http://localhost:3001/api/issues/${issueId}/work-logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: message.trim() }),
      });

      if (!response.ok) {
        throw new Error('Failed to add work log');
      }

      return response.json();
    },
    onSuccess: () => {
      setWorkLogMessage('');
      queryClient.invalidateQueries({ queryKey: ['work-logs', issueId] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (nextStatus: IssueStatus) => {
      const response = await fetch(`http://localhost:3001/api/issues/${issueId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to update status');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
    },
  });

  const uploadAfterPhotoMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`http://localhost:3001/api/issues/${issueId}/after-photo`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload completion photo');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
    },
  });

  const evidence = useMemo(() => parseEvidenceMedia(issue?.imageUrl), [issue?.imageUrl]);

  useEffect(() => {
    if (issue) {
      setInternalNotes(issue.internalNotes ?? '');
    }
  }, [issue]);

  const updateNotesMutation = useMutation({
    mutationFn: async (notes: string) => {
      const response = await fetch(`http://localhost:3001/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ internalNotes: notes || null }),
      });

      if (!response.ok) {
        throw new Error('Failed to update internal notes');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    },
  });

  const activityEvents = useMemo<ActivityEvent[]>(() => {
    if (!issue) return [];
    const events: ActivityEvent[] = [];

    events.push({
      id: 'created',
      icon: 'circle',
      title: 'Issue Reported',
      description: 'Issue was submitted by the student.',
      timestamp: formatDateTime(issue.createdAt),
      actor: issue.author?.name ?? 'Student',
    });

    if (issue.assignedDepartment) {
      events.push({
        id: 'assigned-dept',
        icon: 'building',
        title: 'Assigned to Department',
        description: `Routed to ${issue.assignedDepartment.name}.`,
        timestamp: formatDateTime(issue.updatedAt),
      });
    }

    if (issue.assignedStaff) {
      events.push({
        id: 'assigned-staff',
        icon: 'user',
        title: 'Technician Assigned',
        description: `${issue.assignedStaff.name} has been assigned to this issue.`,
        timestamp: formatDateTime(issue.updatedAt),
      });
    }

    workLogs.forEach((log) => {
      events.push({
        id: log.id,
        icon: 'message',
        title: 'Department Update',
        description: log.message,
        timestamp: formatDateTime(log.createdAt),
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

  if (!token) return null;

  if (issueLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground">Issue not found</p>
          <Button onClick={() => router.push('/department/issues')} className="mt-4">
            Back to Issues
          </Button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Button
          variant="ghost"
          onClick={() => router.push('/department/issues')}
          className="inline-flex items-center gap-2 p-0 text-[13px] font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to issues
        </Button>

        <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="mb-2 text-[12px] font-semibold uppercase text-muted-foreground">
                Issue Information
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{issue.title}</h1>
              <p className="mt-2 flex items-center gap-2 text-[13px] text-muted-foreground">
                <MapPin className="h-4 w-4" />
                {issue.location}
              </p>
            </div>
            <ImpactLevelBadge impactLevel={issue.impactLevel} />
          </div>

          <dl className="grid gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Category</dt>
              <dd className="mt-1 text-[14px] font-semibold capitalize text-foreground">
                {formatCategory(issue.category)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Reported By</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
                <User className="h-4 w-4 text-muted-foreground" />
                {issue.author?.name ?? 'Student'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Assigned To</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
                <User className="h-4 w-4 text-muted-foreground" />
                {issue.assignedStaff?.name ?? 'Unassigned'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase text-muted-foreground">
                Affected Students
              </dt>
              <dd className="mt-1 text-[22px] font-bold text-primary">
                {issue.affectedStudentsCount}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Impact</dt>
              <dd className="mt-1 text-[14px] font-semibold capitalize text-foreground">
                {issue.impactLevel.toLowerCase()}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase text-muted-foreground">Reported</dt>
              <dd className="mt-1 text-[13px] font-medium text-foreground">
                {formatDateTime(issue.createdAt)}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <ProgressBar status={issue.status} />
          </div>

          <div className="mt-5 rounded-lg bg-secondary/30 p-4">
            <p className="text-[13px] leading-relaxed text-foreground whitespace-pre-wrap">
              {issue.description}
            </p>
          </div>

          {issue.status === 'RESOLVED' && (issue.rating || issue.resolutionFeedback) && (
            <div className="mt-5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-bold text-emerald-800 uppercase tracking-wider">Student Resolution Feedback</span>
                <span className="flex gap-0.5 text-amber-500">
                  {issue.rating && [1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className="h-3.5 w-3.5"
                      fill={issue.rating! >= star ? 'currentColor' : 'none'}
                    />
                  ))}
                </span>
              </div>
              {issue.resolutionFeedback ? (
                <p className="text-[13px] italic font-semibold text-emerald-900 leading-relaxed">
                  &ldquo;{issue.resolutionFeedback}&rdquo;
                </p>
              ) : (
                <p className="text-[12px] text-emerald-700 italic">No feedback comment provided.</p>
              )}
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-6">
            <IssueTimeline
              status={issue.status}
              isUpdating={updateStatusMutation.isPending}
              hasPhoto={!!issue.afterImageUrl}
              onStatusChange={(nextStatus) => updateStatusMutation.mutate(nextStatus)}
            />

            <ActivityFeed events={activityEvents} />
            <ResolutionETA status={issue.status} />
            <AttachmentsSection media={evidence} />

            {isManager && (
              <AssignTechnicianCard
                currentAssignedStaffId={issue.assignedStaffId}
                staffMembers={staffMembers}
                isUpdating={assignTechnicianMutation.isPending}
                onAssign={(staffId) => assignTechnicianMutation.mutate(staffId)}
              />
            )}
          </div>

          <div className="space-y-6">
            <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">Student Evidence</h2>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    Uploaded photos and videos from the student report.
                  </p>
                </div>
                {issue.afterImageUrl ? (
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    Completion photo uploaded
                  </span>
                ) : null}
              </div>

              {evidence.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {evidence.map((media, index) => (
                    <EvidenceCard key={`${media.url}-${index}`} media={media} index={index} />
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-10 text-center">
                  <ImageIcon className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
                  <p className="text-[13px] font-semibold text-foreground">No student evidence uploaded</p>
                </div>
              )}

              <div className="mt-5 border-t border-border pt-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-[13px] font-semibold text-foreground">Completion Photo</h3>
                  {!issue.afterImageUrl && issue.status !== 'RESOLVED' ? (
                    <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadAfterPhotoMutation.isPending ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadAfterPhotoMutation.isPending}
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          if (file) {
                            uploadAfterPhotoMutation.mutate(file);
                          }
                          event.currentTarget.value = '';
                        }}
                      />
                    </label>
                  ) : null}
                </div>

                {issue.afterImageUrl ? (
                  <div className="max-w-md overflow-hidden rounded-lg border border-border bg-secondary/20">
                    <img
                      src={issue.afterImageUrl}
                      alt="Completion photo"
                      className="aspect-video h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <p className="text-[12px] text-muted-foreground">No completion photo uploaded yet.</p>
                )}
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-amber-500/10 rounded-md text-amber-600">
                  <Lock className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">Internal Notes</h2>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Private records only visible to staff and managers.
                  </p>
                </div>
              </div>

              <div className="rounded-md bg-amber-500/5 border border-amber-500/10 p-3 flex items-start gap-2">
                <span className="text-[11px] text-amber-800 leading-normal font-medium">
                  🔒 Private: These notes are never shown to student reporters or on public dashboards.
                </span>
              </div>

              <div className="space-y-3">
                <textarea
                  value={internalNotes}
                  onChange={(event) => setInternalNotes(event.target.value)}
                  placeholder="Enter private internal details (e.g. supplier contacted, replacement parts ordered)..."
                  rows={4}
                  className="w-full resize-none rounded-lg border border-input bg-background p-3 text-[13px] outline-none focus:ring-1 focus:ring-ring"
                />
                <div className="flex items-center gap-3">
                  <Button
                    size="sm"
                    onClick={() => updateNotesMutation.mutate(internalNotes)}
                    disabled={updateNotesMutation.isPending}
                    className="gap-2 font-semibold text-[12px] cursor-pointer"
                  >
                    {updateNotesMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    Save Notes
                  </Button>
                  {saveSuccess && (
                    <span className="text-[12px] font-semibold text-emerald-600 animate-fade-in">
                      ✓ Saved successfully
                    </span>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <div className="mb-4">
                <h2 className="text-[15px] font-semibold text-foreground">Work Log</h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Updates posted here are visible in the student timeline.
                </p>
              </div>

              <div className="mb-5 space-y-3">
                <textarea
                  value={workLogMessage}
                  onChange={(event) => setWorkLogMessage(event.target.value)}
                  placeholder="Add an update, e.g. Leak detected"
                  rows={3}
                  className="w-full resize-none rounded-lg border border-input bg-background p-3 text-[13px] outline-none focus:ring-1 focus:ring-ring"
                />
                <Button
                  size="sm"
                  onClick={() => addWorkLogMutation.mutate(workLogMessage)}
                  disabled={!workLogMessage.trim() || addWorkLogMutation.isPending}
                  className="gap-2"
                >
                  {addWorkLogMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Add Update
                </Button>
              </div>

              {logsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : workLogs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-8 text-center">
                  <p className="text-[13px] font-semibold text-foreground">No work log entries yet</p>
                </div>
              ) : (
                <ol className="relative ml-3 space-y-5 border-l border-border pl-5">
                  {workLogs.map((log) => (
                    <li key={log.id} className="relative">
                      <span className="absolute -left-[27px] top-1 flex h-3.5 w-3.5 rounded-full bg-primary ring-4 ring-card" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatTime(log.createdAt)}
                        </p>
                        <p className="text-[11px] font-medium text-muted-foreground">
                          {log.staff.name}
                        </p>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                        {log.message}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
            <IssueComments issueId={issueId} systemEvents={commentSystemEvents} />
          </div>
        </div>
      </div>
    </main>
  );
}

function AssignTechnicianCard({
  currentAssignedStaffId,
  staffMembers,
  isUpdating,
  onAssign,
}: {
  currentAssignedStaffId?: string | null;
  staffMembers: Array<{ id: string; name: string }>;
  isUpdating: boolean;
  onAssign: (staffId: string) => void;
}) {
  const [selectedStaffId, setSelectedStaffId] = useState(currentAssignedStaffId ?? '');

  useEffect(() => {
    setSelectedStaffId(currentAssignedStaffId ?? '');
  }, [currentAssignedStaffId]);

  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-sm space-y-4">
      <div>
        <h2 className="text-[15px] font-semibold text-foreground">Assign Technician</h2>
        <p className="text-[12px] text-muted-foreground mt-1">Delegate this issue to a department staff member.</p>
      </div>

      <div className="space-y-3">
        <select
          value={selectedStaffId}
          onChange={(e) => setSelectedStaffId(e.target.value)}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="">-- Unassigned --</option>
          {staffMembers.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>

        <Button
          size="sm"
          disabled={selectedStaffId === (currentAssignedStaffId ?? '') || isUpdating}
          onClick={() => onAssign(selectedStaffId)}
          className="w-full font-semibold text-[12px]"
        >
          {isUpdating ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
          Save Assignment
        </Button>
      </div>
    </section>
  );
}
