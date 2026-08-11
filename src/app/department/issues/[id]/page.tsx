'use client';

import { fetchWithAuth } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthToken, getUserIdFromToken } from '@/lib/use-auth-token';
import { useIssueComments } from '@/lib/hooks/use-issue-comments';
import { IssueDetail } from '@/components/issues/detail/IssueDetail';
import type { IssueDetailData, IssueStatus, WorkLog } from '@/components/issues/detail/types';

export default function DepartmentIssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const token = useAuthToken();
  const issueId = typeof params.id === 'string' ? params.id : '';

  const currentUserId = useMemo(() => getUserIdFromToken(token), [token]);

  useEffect(() => {
    if (token === null) {
      router.push('/login');
    }
  }, [router, token]);

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      const json = await response.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  const isManager = userProfile?.isManager ?? false;

  const { data: staffMembers = [] } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ['department-staff', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/users/department-staff', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch department staff');
      return response.json();
    },
    enabled: Boolean(token && isManager),
  });

  const assignTechnicianMutation = useMutation({
    mutationFn: async (staffId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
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

      const json = await response.json();
      return json.data ?? json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
    },
  });

  const { data: issue, isLoading: issueLoading } = useQuery<IssueDetailData>({
    queryKey: ['department-issue', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch issue');
      }

      const json = await response.json();
      return json.data ?? json;
    },
    enabled: Boolean(token && issueId),
  });

  const { data: workLogs = [] } = useQuery<WorkLog[]>({
    queryKey: ['work-logs', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/work-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch work logs');
      }

      const json = await response.json();
      return json.data ?? json;
    },
    enabled: Boolean(token && issueId),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (nextStatus: IssueStatus) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/status`, {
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

      const json = await response.json();
      return json.data ?? json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
    },
  });

  const uploadAfterPhotoMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetchWithAuth(`/api/issues/${issueId}/after-photo`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload completion photo');
      }

      const json = await response.json();
      return json.data ?? json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
    },
  });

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
    userRole: userProfile?.role ?? 'DEPARTMENT',
    userName: userProfile?.name ?? 'Department Staff',
  });

  if (!token) return null;

  if (issueLoading || !userProfile) {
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
