import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import type { IssueDetailData, IssueStatus, WorkLog } from '@/features/issues/components/detail/types';

export function useDepartmentIssue(issueId: string, token: string | null | undefined) {
  const queryClient = useQueryClient();

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile', {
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

      return response.json();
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

      return response.json();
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

      const response = await fetchWithAuth(`/api/issues/${issueId}/after-photo`, {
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

  return {
    userProfile,
    isManager,
    staffMembers,
    assignTechnicianMutation,
    issue,
    issueLoading,
    workLogs,
    updateStatusMutation,
    uploadAfterPhotoMutation,
  };
}