'use client';

import { IssueHeader } from './IssueHeader';
import { IssueMetadata } from './IssueMetadata';
import { IssueImageGallery } from './IssueImageGallery';
import { IssueComments } from './IssueComments';
import { IssueAssignment } from './IssueAssignment';
import { IssueActions } from './IssueActions';
import { StatusTimeline, buildIssueTimelineSteps, type TimelineEvent } from '@/features/issues/components/status-timeline';
import type {
  IssueDetailData,
  IssueDetailPermissions,
  IssueStatus,
  SystemEvent,
  CommentItem,
  WorkLog,
} from './types';

interface IssueDetailProps {
  issue: IssueDetailData;
  permissions: IssueDetailPermissions;
  backUrl: string;

  // Comments / Activity data
  comments?: CommentItem[];
  systemEvents?: SystemEvent[];
  workLogs?: WorkLog[];
  currentUserId?: string;
  typingUsers?: { userId: string; userName: string }[];

  // Assignment data
  departments?: Array<{ id: string; name: string }>;
  staffMembers?: Array<{ id: string; name: string }>;

  // Loading states
  isUpdatingStatus?: boolean;
  isUploadingAfterPhoto?: boolean;
  isAssigningDepartment?: boolean;
  isAssigningStaff?: boolean;
  isSendingComment?: boolean;
  isDeletingComment?: boolean;

  // Callbacks
  onStatusChange?: (status: IssueStatus) => void;
  onUploadAfterPhoto?: (file: File) => void;
  onAssignDepartment?: (departmentId: string) => void;
  onAssignStaff?: (staffId: string) => void;
  onSendComment?: (content: string, imageUrl?: string | null, isInternal?: boolean) => void;
  onDeleteComment?: (commentId: string) => void;
  onUploadImage?: (file: File) => Promise<string>;
  onTyping?: () => void;

  // Custom Slots
  topContent?: React.ReactNode;
  bottomContent?: React.ReactNode;
  rightTopContent?: React.ReactNode;
}

export function IssueDetail({
  issue,
  permissions,
  backUrl,
  comments = [],
  systemEvents = [],
  workLogs = [],
  currentUserId,
  typingUsers = [],
  departments = [],
  staffMembers = [],
  isUpdatingStatus = false,
  isUploadingAfterPhoto = false,
  isAssigningDepartment = false,
  isAssigningStaff = false,
  isSendingComment = false,
  isDeletingComment = false,
  onStatusChange,
  onUploadAfterPhoto,
  onAssignDepartment,
  onAssignStaff,
  onSendComment,
  onDeleteComment,
  onUploadImage,
  onTyping,
  topContent,
  bottomContent,
  rightTopContent,
}: IssueDetailProps) {
  if (!issue) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground">Issue not found</p>
        </div>
      </div>
    );
  }

  // Combine worklogs into system events if provided
  const combinedSystemEvents = [...systemEvents];
  workLogs.forEach((log) => {
    combinedSystemEvents.push({
      id: `sys-log-${log.id}`,
      createdAt: log.createdAt,
      icon: 'worklog',
      message: log.message,
      subtext: log.staff.name,
    });
  });

  const timelineSteps = buildIssueTimelineSteps({
    status: issue.status,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
    assignedDepartment: issue.assignedDepartment,
  });

  const timelineEvents: TimelineEvent[] = workLogs.map((log) => ({
    id: log.id,
    message: log.message,
    timestamp: new Date(log.createdAt).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    }) + ' · ' + new Date(log.createdAt).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }),
    actor: log.staff.name,
  }));

  return (
    <main className="min-h-screen bg-background p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <IssueHeader issue={issue} backUrl={backUrl} />

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          {/* Left Column — Main Content */}
          <div className="space-y-6">
            {topContent}

            <section className="rounded-lg border border-border bg-card p-6 shadow-sm">
              <IssueMetadata
                issue={issue}
                permissions={permissions}
                staffMembers={staffMembers}
                isAssigningStaff={isAssigningStaff}
                onAssignStaff={onAssignStaff}
              />
            </section>

            <IssueImageGallery
              issue={issue}
              permissions={permissions}
              isUploadingAfterPhoto={isUploadingAfterPhoto}
              onUploadAfterPhoto={onUploadAfterPhoto}
            />

            {bottomContent}
          </div>

          {/* Right Column — Sidebar */}
          <div className="space-y-6">
            {rightTopContent}

            <IssueComments
              comments={comments}
              systemEvents={combinedSystemEvents}
              permissions={permissions}
              currentUserId={currentUserId}
              typingUsers={typingUsers}
              isSending={isSendingComment}
              isDeleting={isDeletingComment}
              onSendComment={onSendComment}
              onDeleteComment={onDeleteComment}
              onUploadImage={onUploadImage}
              onTyping={onTyping}
            />

            <StatusTimeline steps={timelineSteps} events={timelineEvents} />

            <IssueActions
              status={issue.status}
              permissions={permissions}
              isUpdating={isUpdatingStatus}
              hasPhoto={!!issue.afterImageUrl}
              onStatusChange={onStatusChange}
            />

            <IssueAssignment
              permissions={permissions}
              currentDepartmentId={issue.assignedDepartmentId}
              departments={departments}
              isAssigningDepartment={isAssigningDepartment}
              onAssignDepartment={onAssignDepartment}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
