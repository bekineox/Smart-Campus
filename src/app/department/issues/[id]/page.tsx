'use client';

import { fetchWithAuth } from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthToken, getUserIdFromToken } from '@/lib/use-auth-token';
import { useIssueComments } from '@/features/issues/hooks/use-issue-comments';
import { useDepartmentIssue } from './use-department-issue';
import { IssueDetail } from '@/features/issues/components/detail/IssueDetail';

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
    updateStatusMutation,
    uploadAfterPhotoMutation,
  } = useDepartmentIssue(issueId, token);

  const {
    comments,
    sendMutation,
    deleteMutation,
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

  return (
    <IssueDetail
      issue={issue}
      permissions={{
        canEdit: true,
        canAssignDepartment: false, // Only admins can route to departments
        canAssignStaff: isManager,  // Managers can assign staff
        canChangeStatus: true,
        canComment: true,
        canViewInternalNotes: true,
        canUploadAfterPhoto: true,
      }}
      backUrl="/department/issues"
      comments={comments}
      workLogs={workLogs}
      currentUserId={currentUserId ?? ''}
      typingUsers={typingUsers}
      staffMembers={staffMembers}
      isUpdatingStatus={updateStatusMutation.isPending}
      isUploadingAfterPhoto={uploadAfterPhotoMutation.isPending}
      isAssigningStaff={assignTechnicianMutation.isPending}
      isSendingComment={sendMutation.isPending}
      isDeletingComment={deleteMutation.isPending}
      onStatusChange={(status) => updateStatusMutation.mutate(status)}
      onUploadAfterPhoto={(file) => uploadAfterPhotoMutation.mutate(file)}
      onAssignStaff={(staffId) => assignTechnicianMutation.mutate(staffId)}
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
  );
}
