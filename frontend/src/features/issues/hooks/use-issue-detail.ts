import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { uploadIssueAfterPhoto } from '@/features/issues/utils/upload-client';
import { getWorkBlockerMeta, type DiagnosticSummaryDto, type WorkBlockerReason } from '@/shared';
import type { StaffWorkloadMember } from '@/features/departments/utils/staff-workload';
import type { IssueDetailData, IssueStatus } from '@/features/issues/components/detail/types';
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

export function useIssueDetail(issueId: string, token: string | null | undefined) {
  const queryClient = useQueryClient();
  const toast = useToast();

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
      toast.error(error instanceof Error ? error.message : 'Failed to assign staff member');
    },
    onSuccess: (_data, payload) => {
      const hasStaff =
        typeof payload === 'string' ? Boolean(payload) : Boolean(payload.assignedStaffId);
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-staff', assignedDepartmentId] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      toast.success(hasStaff ? 'Staff assignment updated' : 'Staff unassigned');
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
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['department-issue', issueId] });
      const previous = queryClient.getQueryData<IssueDetailData>(['department-issue', issueId]);
      patchIssueDetail(queryClient, issueId, (current) => ({
        ...current,
        title: payload.title,
        description: payload.description,
        category: payload.category,
        location: payload.location,
        priority: payload.priority,
      }));
      return { previous };
    },
    onError: (error, _payload, context) => {
      restoreIssueDetail(queryClient, issueId, context?.previous);
      toast.error(error instanceof Error ? error.message : 'Failed to update issue details');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      toast.success('Issue details updated');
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
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Failed to delete issue');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      toast.success('Issue deleted');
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
    onMutate: async (departmentId) => {
      await queryClient.cancelQueries({ queryKey: ['department-issue', issueId] });
      const previous = queryClient.getQueryData<IssueDetailData>(['department-issue', issueId]);
      const department = departments.find((dept) => dept.id === departmentId) ?? null;
      patchIssueDetail(queryClient, issueId, (current) => ({
        ...current,
        assignedDepartmentId: departmentId || null,
        assignedDepartment: department ? { id: department.id, name: department.name } : null,
        assignedStaffId: null,
        assignedStaff: null,
      }));
      return { previous };
    },
    onError: (error, _departmentId, context) => {
      restoreIssueDetail(queryClient, issueId, context?.previous);
      toast.error(error instanceof Error ? error.message : 'Failed to route issue to department');
    },
    onSuccess: (_data, departmentId) => {
      queryClient.invalidateQueries({ queryKey: ['department-issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      toast.success(departmentId ? 'Department routing updated' : 'Department routing cleared');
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
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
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
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      toast.success('Issue escalated');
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
