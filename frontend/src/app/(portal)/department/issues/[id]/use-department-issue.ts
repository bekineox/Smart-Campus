import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { uploadIssueAfterPhoto } from '@/features/issues/utils/upload-client';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import {
  getWorkBlockerMeta,
  type DiagnosticSummaryDto,
  type WorkBlockerReason,
} from '@/shared';
import type { IssueDetailData, IssueStatus, WorkLog } from '@/features/issues/components/detail/types';
import { useToast } from '@/components/providers/toast-provider';

function patchIssueDetail(
  queryClient: QueryClient,
  issueId: string,
  updater: (current: IssueDetailData) => IssueDetailData,
) {
  queryClient.setQueryData<IssueDetailData>(['department-issue', issueId], (current) =>
    current ? updater(current) : current,
  );
}

function restoreIssueDetail(
  queryClient: QueryClient,
  issueId: string,
  previous: IssueDetailData | undefined,
) {
  if (previous !== undefined) {
    queryClient.setQueryData(['department-issue', issueId], previous);
  }
}

export function useDepartmentIssue(issueId: string, token: string | null | undefined) {
  const queryClient = useQueryClient();
  const toast = useToast();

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
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['department-issue', issueId] });
      const previous = queryClient.getQueryData<IssueDetailData>(['department-issue', issueId]);
      const normalized =
        typeof payload === 'string'
          ? { assignedStaffId: payload || null }
          : {
              assignedStaffId: payload.assignedStaffId || null,
              helperStaffIds: payload.helperStaffIds,
            };
      const staff = normalized.assignedStaffId
        ? staffMembers.find((member) => member.id === normalized.assignedStaffId) ?? null
        : null;
      const helpers =
        normalized.helperStaffIds !== undefined
          ? normalized.helperStaffIds
              .map((id) => staffMembers.find((member) => member.id === id))
              .filter((member): member is StaffWorkloadMember => Boolean(member))
              .map((member) => ({
                userId: member.id,
                user: {
                  id: member.id,
                  name: member.name,
                  email: member.email,
                  availability: member.availability,
                  specialty: member.specialty ?? null,
                },
              }))
          : undefined;

      patchIssueDetail(queryClient, issueId, (current) => ({
        ...current,
        assignedStaffId: normalized.assignedStaffId,
        assignedStaff: staff
          ? {
              id: staff.id,
              name: staff.name,
              email: staff.email,
              availability: staff.availability,
              specialty: staff.specialty ?? null,
            }
          : null,
        ...(helpers !== undefined ? { helpers } : {}),
      }));
      return { previous };
    },
    onError: (error, _payload, context) => {
      restoreIssueDetail(queryClient, issueId, context?.previous);
      toast.error(error instanceof Error ? error.message : 'Failed to assign technician');
    },
    onSuccess: (_data, payload) => {
      const hasStaff =
        typeof payload === 'string' ? Boolean(payload) : Boolean(payload.assignedStaffId);
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      toast.success(hasStaff ? 'Technician assigned' : 'Technician unassigned');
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
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['department-issue', issueId] });
      const previous = queryClient.getQueryData<IssueDetailData>(['department-issue', issueId]);
      patchIssueDetail(queryClient, issueId, (current) => ({
        ...current,
        status: 'ASSIGNED',
        assignedStaffId: userProfile?.id ?? current.assignedStaffId,
        assignedStaff: userProfile
          ? {
              id: userProfile.id,
              name: userProfile.name,
              email: userProfile.email,
              availability: userProfile.availability,
              specialty: userProfile.specialty ?? null,
            }
          : current.assignedStaff,
      }));
      return { previous };
    },
    onError: (error, _variables, context) => {
      restoreIssueDetail(queryClient, issueId, context?.previous);
      toast.error(error instanceof Error ? error.message : 'Failed to claim ticket');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      toast.success('Ticket claimed and added to your queue');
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
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ['department-issue', issueId] });
      const previous = queryClient.getQueryData<IssueDetailData>(['department-issue', issueId]);
      const nextStatus = typeof input === 'string' ? input : input.status;
      patchIssueDetail(queryClient, issueId, (current) => ({
        ...current,
        status: nextStatus,
      }));
      return { previous };
    },
    onError: (error, _input, context) => {
      restoreIssueDetail(queryClient, issueId, context?.previous);
      toast.error(error instanceof Error ? error.message : 'Failed to update status');
    },
    onSuccess: (_data, input) => {
      const nextStatus = typeof input === 'string' ? input : input.status;
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
      toast.success(`Status updated to ${nextStatus.replace(/_/g, ' ').toLowerCase()}`);
    },
  });

  const uploadAfterPhotoMutation = useMutation({
    mutationFn: (file: File) => uploadIssueAfterPhoto(issueId, file),
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Failed to upload completion photo');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      toast.success('Completion photo uploaded');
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
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['department-issue', issueId] });
      const previous = queryClient.getQueryData<IssueDetailData>(['department-issue', issueId]);
      patchIssueDetail(queryClient, issueId, (current) => ({
        ...current,
        blocker: payload.reason
          ? {
              reason: payload.reason,
              label: getWorkBlockerMeta(payload.reason).label,
              etaNote: payload.etaNote ?? null,
              setAt: new Date().toISOString(),
            }
          : null,
      }));
      return { previous };
    },
    onError: (error, _payload, context) => {
      restoreIssueDetail(queryClient, issueId, context?.previous);
      toast.error(error instanceof Error ? error.message : 'Failed to update work blocker');
    },
    onSuccess: (_data, payload) => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
      toast.success(payload.reason ? 'Work blocker saved' : 'Work blocker cleared');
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
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Failed to escalate issue');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-all-issues'] });
      queryClient.invalidateQueries({ queryKey: ['department-dashboard'] });
      toast.success('Issue escalated');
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