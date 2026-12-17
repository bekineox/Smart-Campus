'use client';

import { useState } from 'react';
import { Hand, Loader2 } from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PageContainer } from '@/components/layout/page-container';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type { DiagnosticSummaryDto, WorkBlockerReason } from '@/shared';
import type { MentionCandidate } from '@/features/issues/utils/comment-mentions';
import { WorkBlockerBanner } from '@/features/issues/components/WorkBlockerBadge';
import { IssueHeader } from './IssueHeader';
import { IssueDescriptionCard, IssueMetadata } from './IssueMetadata';
import { IssueImageGallery } from './IssueImageGallery';
import { IssueComments } from './IssueComments';
import { IssueActions } from './IssueActions';
import { IssueBlockerCard } from './IssueBlockerCard';
import { RoomRepairMemoryCard } from './RoomRepairMemoryCard';
import { WorkOrderPrintSheet } from './WorkOrderPrintSheet';
import { EditIssueDialog, type EditIssuePayload } from './EditIssueDialog';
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
  mentionCandidates?: MentionCandidate[];
  commentError?: string | null;
  onClearCommentError?: () => void;

  // Assignment data
  departments?: Array<{ id: string; name: string }>;
  staffMembers?: StaffWorkloadMember[];

  // Loading & error states
  isUpdatingStatus?: boolean;
  isUploadingAfterPhoto?: boolean;
  uploadAfterPhotoError?: string | null;
  isAssigningDepartment?: boolean;
  routeDepartmentError?: string | null;
  isAssigningStaff?: boolean;
  isClaiming?: boolean;
  claimError?: string | null;
  isSendingComment?: boolean;
  isEditingComment?: boolean;
  isDeletingComment?: boolean;
  isSavingBlocker?: boolean;
  blockerError?: string | null;
  isEscalating?: boolean;
  escalationError?: string | null;
  isEditingIssue?: boolean;
  editIssueError?: string | null;
  isDeletingIssue?: boolean;
  deleteIssueError?: string | null;

  // Callbacks
  onStatusChange?: (
    status: IssueStatus,
    diagnosticSummary?: DiagnosticSummaryDto | null,
    rejectionReason?: string | null
  ) => void;
  onEscalate?: (note?: string) => void;
  onEditIssue?: (payload: EditIssuePayload) => Promise<unknown>;
  onDeleteIssue?: () => void | Promise<unknown>;
  onSaveBlocker?: (payload: { reason: WorkBlockerReason | null; etaNote?: string | null }) => void;
  onUploadAfterPhoto?: (file: File) => void;
  onAssignDepartment?: (departmentId: string) => void;
  onAssignStaff?: (staffId: string) => void;
  onAssignCrew?: (leadStaffId: string | null, helperStaffIds: string[]) => void;
  onClaim?: () => void;
  onSendComment?: (
    content: string,
    imageUrl?: string | null,
    isInternal?: boolean
  ) => void | Promise<unknown>;
  onEditComment?: (commentId: string, content: string, imageUrl?: string | null) => void;
  onDeleteComment?: (commentId: string) => void;
  onUploadImage?: (file: File) => Promise<string>;
  onRemoveUploadedImage?: (imageUrl: string) => void | Promise<void>;
  onTyping?: (options?: { isInternal?: boolean; isTyping?: boolean }) => void;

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
  mentionCandidates = [],
  commentError = null,
  onClearCommentError,
  departments = [],
  staffMembers = [],
  isUpdatingStatus = false,
  isUploadingAfterPhoto = false,
  uploadAfterPhotoError = null,
  isAssigningDepartment = false,
  routeDepartmentError = null,
  isAssigningStaff = false,
  isClaiming = false,
  claimError = null,
  isSendingComment = false,
  isEditingComment = false,
  isDeletingComment = false,
  isSavingBlocker = false,
  blockerError = null,
  isEscalating = false,
  escalationError = null,
  isEditingIssue = false,
  editIssueError = null,
  isDeletingIssue = false,
  deleteIssueError = null,
  onStatusChange,
  onEscalate,
  onEditIssue,
  onDeleteIssue,
  onSaveBlocker,
  onUploadAfterPhoto,
  onAssignDepartment,
  onAssignStaff,
  onAssignCrew,
  onClaim,
  onSendComment,
  onEditComment,
  onDeleteComment,
  onUploadImage,
  onRemoveUploadedImage,
  onTyping,
  topContent,
  bottomContent,
  rightTopContent,
}: IssueDetailProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  if (!issue) {
    return (
      <div className="min-h-screen bg-background">
        <PageTopbar />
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

  const canPrintWorkOrder = Boolean(
    permissions.canPrintWorkOrder ?? permissions.canViewInternalNotes
  );

  const handlePrintWorkOrder = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-background print:bg-white">
      <div className="print:hidden">
        <PageTopbar />
      </div>
      <PageContainer className={permissions.canChangeStatus ? 'max-md:pb-32 print:pb-0' : undefined}>
        <div className="space-y-6 print:hidden">
          <IssueHeader
            issue={issue}
            backUrl={backUrl}
            onPrintWorkOrder={canPrintWorkOrder ? handlePrintWorkOrder : undefined}
            onRequestEdit={
              permissions.canEdit && onEditIssue
                ? () => setEditDialogOpen(true)
                : undefined
            }
            onRequestDelete={
              permissions.canDelete && onDeleteIssue
                ? () => setConfirmDeleteOpen(true)
                : undefined
            }
            isDeleting={isDeletingIssue}
          />

          {deleteIssueError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-[13px] font-medium text-destructive"
            >
              {deleteIssueError}
            </div>
          )}

          {issue.blocker && <WorkBlockerBanner blocker={issue.blocker} />}

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Main Column: Description, Photos (when present/uploadable), Student Slots, Activity */}
            <div className="min-w-0 space-y-5">
              {topContent}

              <IssueDescriptionCard issue={issue} />

              {permissions.canViewInternalNotes && (
                <RoomRepairMemoryCard
                  issueId={issue.id}
                  location={issue.location}
                  detailBasePath={backUrl}
                  enabled={permissions.canViewInternalNotes}
                />
              )}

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
                mentionCandidates={mentionCandidates}
                commentError={commentError}
                onClearCommentError={onClearCommentError}
                isSending={isSendingComment}
                isEditing={isEditingComment}
                isDeleting={isDeletingComment}
                onSendComment={onSendComment}
                onEditComment={onEditComment}
                onDeleteComment={onDeleteComment}
                onUploadImage={onUploadImage}
                onRemoveUploadedImage={onRemoveUploadedImage}
                onTyping={onTyping}
              />
            </div>

            {/* Clean Sticky Right Rail */}
            <aside
              aria-label="Ticket properties and workflow"
              className="min-w-0 space-y-4 lg:sticky lg:top-20"
            >
              {rightTopContent}

              {permissions.canClaim && onClaim && (
                <section className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-2.5">
                  <div>
                    <h2 className="text-[12px] font-semibold uppercase tracking-wider text-primary">
                      Open Pool Ticket
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      This routine ticket is unassigned in your department. Claim it to become Lead Technician.
                    </p>
                  </div>
                  {claimError && (
                    <p className="text-xs font-medium text-destructive">{claimError}</p>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    disabled={isClaiming}
                    onClick={onClaim}
                    className="w-full gap-1.5"
                  >
                    {isClaiming ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Hand className="h-3.5 w-3.5" />
                    )}
                    Claim Ticket
                  </Button>
                </section>
              )}

              <IssueActions
                status={issue.status}
                permissions={permissions}
                isUpdating={isUpdatingStatus}
                isEscalating={isEscalating}
                escalationError={escalationError}
                escalationCount={issue.escalationCount ?? 0}
                hasPhoto={!!issue.afterImageUrl}
                onStatusChange={onStatusChange}
                onEscalate={onEscalate}
              />

              {onSaveBlocker && (
                <IssueBlockerCard
                  status={issue.status}
                  blocker={issue.blocker}
                  canManage={Boolean(permissions.canManageBlocker ?? permissions.canChangeStatus)}
                  isSaving={isSavingBlocker}
                  errorMessage={blockerError}
                  onSaveBlocker={onSaveBlocker}
                />
              )}

              <IssueMetadata
                issue={issue}
                permissions={permissions}
                departments={departments}
                staffMembers={staffMembers}
                isAssigningDepartment={isAssigningDepartment}
                routeDepartmentError={routeDepartmentError}
                isAssigningStaff={isAssigningStaff}
                onAssignDepartment={onAssignDepartment}
                onAssignStaff={onAssignStaff}
                onAssignCrew={onAssignCrew}
              />
            </aside>
          </div>
        </div>

        {canPrintWorkOrder && <WorkOrderPrintSheet issue={issue} />}
      </PageContainer>

      {permissions.canEdit && onEditIssue && (
        <EditIssueDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          issue={issue}
          isPending={isEditingIssue}
          errorMessage={editIssueError}
          onSubmit={onEditIssue}
        />
      )}

      {permissions.canDelete && onDeleteIssue && (
        <ConfirmDialog
          open={confirmDeleteOpen}
          onOpenChange={setConfirmDeleteOpen}
          title="Delete Issue Permanently?"
          description={`This will permanently delete "${issue.title}" along with its comments, images, and notifications.`}
          confirmLabel="Delete Ticket"
          variant="destructive"
          isPending={isDeletingIssue}
          onConfirm={async () => {
            await onDeleteIssue();
            setConfirmDeleteOpen(false);
          }}
        />
      )}
    </div>
  );
}
