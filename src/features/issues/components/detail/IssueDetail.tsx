'use client';

import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { IssueHeader } from './IssueHeader';
import { IssueDescriptionCard, IssueMetadata } from './IssueMetadata';
import { IssueImageGallery } from './IssueImageGallery';
import { IssueComments } from './IssueComments';
import { IssueAssignment } from './IssueAssignment';
import { IssueActions } from './IssueActions';
import { WorkOrderPrintSheet } from './WorkOrderPrintSheet';
import {
  StatusTimeline,
  buildIssueTimelineSteps,
  type TimelineEvent,
} from '@/features/issues/components/status-timeline';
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

  // Loading & error states
  isUpdatingStatus?: boolean;
  isUploadingAfterPhoto?: boolean;
  uploadAfterPhotoError?: string | null;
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
  uploadAfterPhotoError = null,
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
      <div className="min-h-screen bg-background">
        <Topbar />
        <PageContainer>
          <div className="flex min-h-[60vh] items-center justify-center p-6">
            <p className="text-lg font-semibold text-foreground">Issue not found</p>
          </div>
        </PageContainer>
      </div>
    );
  }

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
    timestamp:
      new Date(log.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }) +
      ' · ' +
      new Date(log.createdAt).toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      }),
    actor: log.staff.name,
  }));

  const handlePrintWorkOrder = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <div className="print:hidden">
        <Topbar />
      </div>
      <PageContainer>
        <div className="space-y-6 print:hidden">
          <IssueHeader
            issue={issue}
            backUrl={backUrl}
            onPrintWorkOrder={handlePrintWorkOrder}
          />

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px] xl:grid-cols-[minmax(0,1fr)_370px]">
            {/* Main Column: Description, Before/After Evidence, Student Slots, Activity */}
            <div className="min-w-0 space-y-6">
              {topContent}

              <IssueDescriptionCard issue={issue} />

              <IssueImageGallery
                issue={issue}
                permissions={permissions}
                isUploadingAfterPhoto={isUploadingAfterPhoto}
                uploadAfterPhotoError={uploadAfterPhotoError}
                onUploadAfterPhoto={onUploadAfterPhoto}
              />

              {bottomContent}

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
            </div>

            {/* Sticky Right Properties Rail */}
            <aside
              aria-label="Ticket properties and workflow"
              className="min-w-0 space-y-5 lg:sticky lg:top-20"
            >
              {rightTopContent}

              <IssueActions
                status={issue.status}
                permissions={permissions}
                isUpdating={isUpdatingStatus}
                hasPhoto={!!issue.afterImageUrl}
                onStatusChange={onStatusChange}
              />

              <IssueAssignment
                permissions={permissions}
                currentDepartmentId={issue.assignedDepartmentId ?? issue.assignedDepartment?.id}
                departments={departments}
                isAssigningDepartment={isAssigningDepartment}
                onAssignDepartment={onAssignDepartment}
              />

              <IssueMetadata
                issue={issue}
                permissions={permissions}
                staffMembers={staffMembers}
                isAssigningStaff={isAssigningStaff}
                onAssignStaff={onAssignStaff}
              />

              <StatusTimeline steps={timelineSteps} events={timelineEvents} />
            </aside>
          </div>
        </div>

        <WorkOrderPrintSheet issue={issue} />
      </PageContainer>
    </div>
  );
}
