import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { uploadIssueAfterPhoto } from '@/features/issues/utils/upload-client';
import type { DiagnosticSummaryDto, WorkBlockerReason } from '@/shared';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type { IssueDetailData, IssueStatus } from '@/features/issues/components/detail/types';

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

  const workLogs = issue?.workLogs ?? [];

  const assignedDepartmentId = issue?.assignedDepartmentId ?? '';
  const { data: staffMembers = [] } = useQuery<StaffWorkloadMember[]>({
    queryKey: ['department-staff', assignedDepartmentId, token],
    queryFn: async () => {
      const response = await fetchWithAuth(
        `/api/users/department-staff?departmentId=${encodeURIComponent(assignedDepartmentId)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!response.ok) return [];
      return response.json();
    },
    enabled: Boolean(token && assignedDepartmentId),
  });

  const assignStaffMutation = useMutation({
    mutationFn: async (
      payload: string | { assignedStaffId: string | null; helperStaffIds?: string[] }
    ) => {
      const bodyPayload =
        typeof payload === 'string'
          ? { assignedStaffId: payload || null }
          : {
              assignedStaffId: payload.assignedStaffId || null,
              ...(payload.helperStaffIds !== undefined
                ? { helperStaffIds: payload.helperStaffIds }
                : {}),
            };

      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bodyPayload),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to assign staff member');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-staff', assignedDepartmentId] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
    },
  });

  const editIssueMutation = useMutation({
    mutationFn: async (payload: {
      title: string;
      description: string;
      category: string;
      location: string;
      priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    }) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to update issue details');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const deleteIssueMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to delete issue');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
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
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to route issue to department');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (
      input:
        | IssueStatus
        | {
            status: IssueStatus;
            diagnosticSummary?: DiagnosticSummaryDto | null;
            rejectionReason?: string | null;
          }
    ) => {
      const payload = typeof input === 'string' ? { status: input } : input;
      const response = await fetchWithAuth(`/api/issues/${issueId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to update status');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
    },
  });

  const uploadAfterPhotoMutation = useMutation({
    mutationFn: (file: File) => uploadIssueAfterPhoto(issueId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
    },
  });

  const setBlockerMutation = useMutation({
    mutationFn: async (payload: {
      reason: WorkBlockerReason | null;
      etaNote?: string | null;
    }) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/blocker`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to update work blocker');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
    },
  });

  const escalateIssueMutation = useMutation({
    mutationFn: async (note?: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/escalate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bumpPriority: true,
          ...(note?.trim() ? { note: note.trim() } : {}),
        }),
      });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to escalate issue');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
    },
  });

  return {
    departments,
    staffMembers,
    issue,
    issueLoading,
    workLogs,
    profile,
    routeDepartmentMutation,
    assignStaffMutation,
    updateStatusMutation,
    uploadAfterPhotoMutation,
    setBlockerMutation,
    escalateIssueMutation,
    editIssueMutation,
    deleteIssueMutation,
  };
}
