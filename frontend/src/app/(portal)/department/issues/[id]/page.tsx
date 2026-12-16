'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthToken, getUserIdFromToken } from '@/lib/use-auth-token';
import { useIssueComments } from '@/features/issues/hooks/use-issue-comments';
import { uploadCommentImage, deleteCommentImage } from '@/features/issues/utils/upload-client';
import { useDepartmentIssue } from './use-department-issue';
import { IssueDetail } from '@/features/issues/components/detail/IssueDetail';
import { isPoolClaimableTicket } from '@/features/issues/utils/issue-permissions';

export default function DepartmentIssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const token = useAuthToken();
  const issueId = typeof params.id === 'string' ? params.id : '';

  const currentUserId = useMemo(() => getUserIdFromToken(token), [token]);

  useEffect(() => {
    if (token === null) {
      router.push('/login');
    }
  }, [router, token]);

  const {
    issue,
    issueLoading,
    workLogs,
    userProfile: profile,
    isManager,
    staffMembers,
    assignTechnicianMutation,
    claimIssueMutation,
    updateStatusMutation,
    uploadAfterPhotoMutation,
    setBlockerMutation,
    escalateIssueMutation,
  } = useDepartmentIssue(issueId, token);

  const {
    comments,
    mentionCandidates,
    sendMutation,
    editMutation,
    deleteMutation,
    commentError,
    clearCommentError,
    typingUsers,
    notifyTyping,
  } = useIssueComments({
    issueId,
    token,
    userId: currentUserId ?? '',
    userRole: profile?.role ?? 'DEPARTMENT',
    userName: profile?.name ?? 'Department Staff',
  });

  if (!token) return null;

  if (issueLoading || !profile) {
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

  const isLeadOrManager = isManager || issue.assignedStaffId === currentUserId;
  const isHelper = Boolean(
    currentUserId && issue.helpers?.some((h) => h.userId === currentUserId),
  );
  const canExecuteWork = isLeadOrManager || isHelper;
  const canClaim =
    !isManager &&
    Boolean(profile.departmentId) &&
    issue.assignedDepartmentId === profile.departmentId &&
    isPoolClaimableTicket(issue);

  return (
    <IssueDetail
      issue={issue}
      permissions={{
        canEdit: isLeadOrManager,
        canAssignDepartment: false, // Only admins can route to departments
        canAssignStaff: isManager,  // Managers can assign staff
        canChangeStatus: canExecuteWork,
        canReject: isLeadOrManager,
        canEscalate: isManager,
        canComment: true,
        canViewInternalNotes: canExecuteWork,
        canUploadAfterPhoto: canExecuteWork,
        canClaim,
        canManageBlocker: canExecuteWork,
        canPrintWorkOrder: true,
      }}
      backUrl="/department/issues"
      comments={comments}
      workLogs={workLogs}
      currentUserId={currentUserId ?? ''}
      typingUsers={typingUsers}
      mentionCandidates={mentionCandidates}
      commentError={commentError}
      onClearCommentError={clearCommentError}
      staffMembers={staffMembers}
      isUpdatingStatus={updateStatusMutation.isPending}
      isUploadingAfterPhoto={uploadAfterPhotoMutation.isPending}
      uploadAfterPhotoError={
        uploadAfterPhotoMutation.error instanceof Error
          ? uploadAfterPhotoMutation.error.message
          : null
      }
      isAssigningStaff={assignTechnicianMutation.isPending}
      isClaiming={claimIssueMutation.isPending}
      claimError={
        claimIssueMutation.error instanceof Error
          ? claimIssueMutation.error.message
          : null
      }
      isSendingComment={sendMutation.isPending}
      isEditingComment={editMutation.isPending}
      isDeletingComment={deleteMutation.isPending}
      isSavingBlocker={setBlockerMutation.isPending}
      blockerError={
        setBlockerMutation.error instanceof Error
          ? setBlockerMutation.error.message
          : null
      }
      isEscalating={escalateIssueMutation.isPending}
      escalationError={
        escalateIssueMutation.error instanceof Error
          ? escalateIssueMutation.error.message
          : null
      }
      onStatusChange={(status, diagnosticSummary, rejectionReason) =>
        updateStatusMutation.mutate({ status, diagnosticSummary, rejectionReason })
      }
      onEscalate={(note) => escalateIssueMutation.mutate(note)}
      onSaveBlocker={(payload) => setBlockerMutation.mutate(payload)}
      onUploadAfterPhoto={(file) => uploadAfterPhotoMutation.mutate(file)}
      onAssignStaff={(staffId) => assignTechnicianMutation.mutate(staffId)}
      onAssignCrew={(assignedStaffId, helperStaffIds) =>
        assignTechnicianMutation.mutate({ assignedStaffId, helperStaffIds })
      }
      onClaim={() => claimIssueMutation.mutate()}
      onSendComment={(content, imageUrl, isInternal) =>
        sendMutation.mutateAsync({ content, imageUrl, isInternal })
      }
      onEditComment={(commentId, content, imageUrl) =>
        editMutation.mutate({ commentId, content, imageUrl })
      }
      onDeleteComment={(commentId) => deleteMutation.mutate(commentId)}
      onTyping={notifyTyping}
      onUploadImage={uploadCommentImage}
      onRemoveUploadedImage={deleteCommentImage}
    />
  );
}
