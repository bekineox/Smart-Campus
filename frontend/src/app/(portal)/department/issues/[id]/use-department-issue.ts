import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { uploadIssueAfterPhoto } from '@/features/issues/utils/upload-client';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type { DiagnosticSummaryDto, WorkBlockerReason } from '@/shared';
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

  const { data: staffMembers = [] } = useQuery<StaffWorkloadMember[]>({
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
        throw new Error(errorBody.message ?? 'Failed to assign technician');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const claimIssueMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/claim`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message ?? 'Failed to claim ticket');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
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

  const workLogs: WorkLog[] = issue?.workLogs ?? [];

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
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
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
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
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
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
    },
  });

  return {
    userProfile,
    isManager,
    staffMembers,
    assignTechnicianMutation,
    claimIssueMutation,
    issue,
    issueLoading,
    workLogs,
    updateStatusMutation,
    uploadAfterPhotoMutation,
    setBlockerMutation,
    escalateIssueMutation,
  };
}