'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { readApiErrorMessage } from '@/lib/api-error';
import { InlineErrorAlert } from '@/components/ui/feedback/error-state';
import { invalidateStudentIssueCaches } from '@/features/issues/utils/cache-invalidation';
import { useToast } from '@/components/providers/toast-provider';

interface AffectedStatusProps {
  issueId: string;
  token?: string | null;
  isAffected: boolean;
}

export function AffectedStatus({ issueId, token, isAffected }: AffectedStatusProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [showAffectedForm, setShowAffectedForm] = useState(false);
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');

  const invalidateImpactQueries = () => {
    void invalidateStudentIssueCaches(queryClient, issueId);
  };

  const authHeaders = (extra?: Record<string, string>) => {
    const headers: Record<string, string> = { ...(extra ?? {}) };
    if (token && token !== '__smart_campus_cookie_auth__') {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  const markAffectedMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/affected`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          building: building.trim() || undefined,
          floor: floor.trim() || undefined,
        }),
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to mark as affected'));
      }
      return response.json();
    },
    onSuccess: () => {
      setShowAffectedForm(false);
      setBuilding('');
      setFloor('');
      invalidateImpactQueries();
      toast.success('Marked as affected — thanks for reporting your impact');
    },
  });

  const removeAffectedMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/affected`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to remove affected status'));
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateImpactQueries();
      toast.success('Removed from affected students');
    },
  });

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
      <h3 className="text-[15px] font-bold text-foreground">Are you affected?</h3>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Mark yourself as affected to help departments understand real campus impact.
      </p>

      {!isAffected ? (
        <div className="mt-4 space-y-4">
          {!showAffectedForm ? (
            <Button
              onClick={() => setShowAffectedForm(true)}
              className="h-10 rounded-lg text-[13px] font-semibold"
            >
              I Am Affected
            </Button>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-[12px]">Building (optional)</Label>
                  <Input
                    placeholder="e.g. Dormitory C"
                    value={building}
                    onChange={(e) => setBuilding(e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px]">Floor (optional)</Label>
                  <Input
                    placeholder="e.g. 1"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    className="h-9"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => markAffectedMutation.mutate()}
                  disabled={markAffectedMutation.isPending}
                  className="h-9 rounded-lg text-[13px] font-semibold"
                >
                  {markAffectedMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Confirm I Am Affected
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    markAffectedMutation.reset();
                    setShowAffectedForm(false);
                  }}
                  className="h-9 rounded-lg text-[13px]"
                >
                  Cancel
                </Button>
              </div>
              <InlineErrorAlert
                message={
                  markAffectedMutation.isError
                    ? (markAffectedMutation.error as Error).message
                    : null
                }
                onDismiss={() => markAffectedMutation.reset()}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-[13px] font-medium text-emerald-600 dark:text-emerald-400">
            You have marked yourself as affected for this issue.
          </p>
          <Button
            variant="outline"
            onClick={() => removeAffectedMutation.mutate()}
            disabled={removeAffectedMutation.isPending}
            className="h-9 rounded-lg border-border text-[13px] font-semibold"
          >
            {removeAffectedMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Remove My Affected Status
          </Button>
          <InlineErrorAlert
            message={
              removeAffectedMutation.isError
                ? (removeAffectedMutation.error as Error).message
                : null
            }
            onDismiss={() => removeAffectedMutation.reset()}
          />
        </div>
      )}
    </div>
  );
}
