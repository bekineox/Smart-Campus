'use client';

import { useCallback, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import type {
  TriagePriority,
  TriageStatus,
} from '@/features/issues/components/AdminBulkTriageBar';

interface BulkTriagePayload {
  issueIds: string[];
  assignedDepartmentId?: string | null;
  priority?: TriagePriority;
  status?: TriageStatus;
}

interface BulkTriageResponse {
  updatedCount: number;
  updatedIds: string[];
  departmentName?: string | null;
}

interface UseAdminBulkTriageOptions {
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}

/**
 * Shared selection + mutation state for Admin bulk triage controls on /admin/issues and /admin/assignments.
 */
export function useAdminBulkTriage(options?: UseAdminBulkTriageOptions) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkSuccess, setBulkSuccess] = useState<string | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const toggleSelect = useCallback((issueId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(issueId)) {
        next.delete(issueId);
      } else {
        next.add(issueId);
      }
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((visibleIds: string[], checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of visibleIds) {
        if (checked) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const clearMessages = useCallback(() => {
    setBulkSuccess(null);
    setBulkError(null);
  }, []);

  const bulkTriageMutation = useMutation<BulkTriageResponse, Error, BulkTriagePayload>({
    mutationFn: async (payload) => {
      setBulkSuccess(null);
      setBulkError(null);
      const res = await fetchWithAuth('/api/admin/issues/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Bulk triage update failed');
      }
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setSelectedIds(new Set());

      let message = `Updated ${data.updatedCount} issue(s).`;
      if (variables.assignedDepartmentId && data.departmentName) {
        message = `Routed ${data.updatedCount} issue(s) to ${data.departmentName} and notified department managers.`;
      } else if (variables.assignedDepartmentId === null) {
        message = `Unassigned ${data.updatedCount} issue(s) back to triage.`;
      } else if (variables.status) {
        message = `Updated status to ${variables.status.replaceAll('_', ' ')} for ${data.updatedCount} issue(s).`;
      } else if (variables.priority) {
        message = `Updated priority to ${variables.priority} for ${data.updatedCount} issue(s).`;
      }
      setBulkSuccess(message);
      options?.onSuccess?.(message);
    },
    onError: (err) => {
      const message = err.message || 'Bulk triage update failed';
      setBulkError(message);
      options?.onError?.(message);
    },
  });

  const handleBulkRoute = useCallback(
    async (departmentId: string) => {
      if (selectedIds.size === 0) return;
      await bulkTriageMutation.mutateAsync({
        issueIds: Array.from(selectedIds),
        assignedDepartmentId: departmentId,
      });
    },
    [selectedIds, bulkTriageMutation]
  );

  const handleBulkPriority = useCallback(
    async (priority: TriagePriority) => {
      if (selectedIds.size === 0) return;
      await bulkTriageMutation.mutateAsync({
        issueIds: Array.from(selectedIds),
        priority,
      });
    },
    [selectedIds, bulkTriageMutation]
  );

  const handleBulkUnassign = useCallback(async () => {
    if (selectedIds.size === 0) return;
    await bulkTriageMutation.mutateAsync({
      issueIds: Array.from(selectedIds),
      assignedDepartmentId: null,
    });
  }, [selectedIds, bulkTriageMutation]);

  const handleBulkStatus = useCallback(
    async (status: TriageStatus) => {
      if (selectedIds.size === 0) return;
      await bulkTriageMutation.mutateAsync({
        issueIds: Array.from(selectedIds),
        status,
      });
    },
    [selectedIds, bulkTriageMutation]
  );

  return {
    selectedIds,
    setSelectedIds,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    bulkSuccess,
    bulkError,
    setBulkSuccess,
    setBulkError,
    clearMessages,
    isBulkPending: bulkTriageMutation.isPending,
    handleBulkRoute,
    handleBulkUnassign,
    handleBulkPriority,
    handleBulkStatus,
  };
}
