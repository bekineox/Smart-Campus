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

export default function AdminIssueDetailPage() {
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

  const { data: departments = [] } = useQuery<Array<{ id: string; name: string; isOperational: boolean }>>({
    queryKey: ['departments', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/departments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch departments');
      const json = await response.json();
      return json.data ?? json;
    },
    enabled: Boolean(token),
  });

  const routeDepartmentMutation = useMutation({
    mutationFn: async (departmentId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ assignedDepartmentId: departmentId || null }),
      });

      if (!response.ok) {
        throw new Error('Failed to route issue to department');
      }

      return response.json();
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

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      const json = await res.json();
      return json.data ?? json;
    },
    enabled: !!token,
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
        canAssignDepartment: true,
        canAssignStaff: false,
        canChangeStatus: true,
        canComment: true,
        canViewInternalNotes: true,
        canUploadAfterPhoto: true,
      }}
      backUrl="/admin/issues"
      comments={comments}
      workLogs={workLogs}
      currentUserId={currentUserId ?? ''}
      typingUsers={typingUsers}
      departments={departments.filter((d) => d.isOperational)}
      isUpdatingStatus={updateStatusMutation.isPending}
      isUploadingAfterPhoto={uploadAfterPhotoMutation.isPending}
      isAssigningDepartment={routeDepartmentMutation.isPending}
      isSendingComment={sendMutation.isPending}
      isDeletingComment={deleteMutation.isPending}
      onStatusChange={(status) => updateStatusMutation.mutate(status)}
      onUploadAfterPhoto={(file) => uploadAfterPhotoMutation.mutate(file)}
      onAssignDepartment={(deptId) => routeDepartmentMutation.mutate(deptId)}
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
