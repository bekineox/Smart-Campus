import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import type { IssueDetailData, IssueStatus, WorkLog } from '@/features/issues/components/detail/types';

export function useIssueDetail(issueId: string, token: string | null | undefined) {
  const queryClient = useQueryClient();

  const { data: departments = [] } = useQuery<Array<{ id: string; name: string; isOperational: boolean }>>({
    queryKey: ['departments', token],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/departments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch departments');
      return response.json();
    },
    enabled: Boolean(token),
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

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
    enabled: !!token,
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
    departments,
    issue,
    issueLoading,
    workLogs,
    profile,
    routeDepartmentMutation,
    updateStatusMutation,
    uploadAfterPhotoMutation,
  };
}
