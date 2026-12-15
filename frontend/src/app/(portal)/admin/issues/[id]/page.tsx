'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthToken, getUserIdFromToken } from '@/lib/use-auth-token';
import { useIssueComments } from '@/features/issues/hooks/use-issue-comments';
import { uploadCommentImage, deleteCommentImage } from '@/features/issues/utils/upload-client';
import { useIssueDetail } from '@/features/issues/hooks/use-issue-detail';
import { IssueDetail } from '@/features/issues/components/detail/IssueDetail';

export default function AdminIssueDetailPage() {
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
    departments,
    staffMembers,
    issue,
    issueLoading,
    profile,
    routeDepartmentMutation,
    assignStaffMutation,
    updateStatusMutation,
    uploadAfterPhotoMutation,
    setBlockerMutation,
    escalateIssueMutation,
    editIssueMutation,
    deleteIssueMutation,
  } = useIssueDetail(issueId, token);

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
    userRole: 'ADMIN',
    userName: profile?.name ?? 'Admin',
  });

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
          <Button onClick={() => router.push('/admin/issues')} className="mt-4">
            Back to Issues
          </Button>
        </div>
      </div>
    );
  }

  return (
    <IssueDetail
      issue={issue}
      permissions={{
        canEdit: true,
        canDelete: true,
        canAssignDepartment: true,
        canAssignStaff: Boolean(issue.assignedDepartmentId),
        canChangeStatus: true,
        canReject: true,
        canEscalate: true,
        canComment: true,
        canDeleteAnyComment: true,
        canViewInternalNotes: true,
        canUploadAfterPhoto: true,
        canManageBlocker: true,
        canPrintWorkOrder: true,
      }}
      backUrl="/admin/issues"
      comments={comments}
      workLogs={issue.workLogs ?? []}
      currentUserId={currentUserId ?? ''}
      typingUsers={typingUsers}
      mentionCandidates={mentionCandidates}
      commentError={commentError}
      onClearCommentError={clearCommentError}
      departments={departments.filter((d) => d.isOperational)}
      staffMembers={staffMembers}
      isUpdatingStatus={updateStatusMutation.isPending}
      isUploadingAfterPhoto={uploadAfterPhotoMutation.isPending}
      uploadAfterPhotoError={
        uploadAfterPhotoMutation.error instanceof Error
          ? uploadAfterPhotoMutation.error.message
          : null
      }
      isAssigningDepartment={routeDepartmentMutation.isPending}
      routeDepartmentError={
        routeDepartmentMutation.error instanceof Error
          ? routeDepartmentMutation.error.message
          : null
      }
      isAssigningStaff={assignStaffMutation.isPending}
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
      isEditingIssue={editIssueMutation.isPending}
      editIssueError={
        editIssueMutation.error instanceof Error
          ? editIssueMutation.error.message
          : null
      }
      isDeletingIssue={deleteIssueMutation.isPending}
      deleteIssueError={
        deleteIssueMutation.error instanceof Error
          ? deleteIssueMutation.error.message
          : null
      }
      onStatusChange={(status, diagnosticSummary, rejectionReason) =>
        updateStatusMutation.mutate({ status, diagnosticSummary, rejectionReason })
      }
      onEscalate={(note) => escalateIssueMutation.mutate(note)}
      onEditIssue={(payload) => editIssueMutation.mutateAsync(payload)}
      onDeleteIssue={async () => {
        await deleteIssueMutation.mutateAsync();
        router.push('/admin/issues');
      }}
      onSaveBlocker={(payload) => setBlockerMutation.mutate(payload)}
      onUploadAfterPhoto={(file) => uploadAfterPhotoMutation.mutate(file)}
      onAssignDepartment={(deptId) => routeDepartmentMutation.mutate(deptId)}
      onAssignStaff={(staffId) => assignStaffMutation.mutate(staffId)}
      onAssignCrew={(assignedStaffId, helperStaffIds) =>
        assignStaffMutation.mutate({ assignedStaffId, helperStaffIds })
      }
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
