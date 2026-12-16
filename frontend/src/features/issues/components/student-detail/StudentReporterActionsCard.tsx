'use client';

import { useState } from 'react';
import { Edit3, Loader2, Trash2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { fetchWithAuth } from '@/lib/api';
import { canStudentEditIssue } from '@/features/issues/utils/issue-permissions';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';

export interface StudentEditableIssue {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  priority: string;
  status: string;
  authorId?: string | null;
}

interface StudentReporterActionsCardProps {
  issue: StudentEditableIssue;
  currentUserId: string;
  currentUserRole?: string;
  token?: string | null;
  onUpdated?: () => void;
  onWithdrawn?: () => void;
}

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
] as const;

export function StudentReporterActionsCard({
  issue,
  currentUserId,
  currentUserRole = 'STUDENT',
  token,
  onUpdated,
  onWithdrawn,
}: StudentReporterActionsCardProps) {
  const queryClient = useQueryClient();
  const { reportableCategories } = useIssueCategories();

  const [mode, setMode] = useState<'idle' | 'edit' | 'withdraw'>('idle');
  const [title, setTitle] = useState(issue.title);
  const [description, setDescription] = useState(issue.description);
  const [category, setCategory] = useState(issue.category);
  const [location, setLocation] = useState(issue.location);
  const [priority, setPriority] = useState(issue.priority || 'MEDIUM');
  const [withdrawReason, setWithdrawReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const canManage = canStudentEditIssue(
    { id: currentUserId, role: currentUserRole },
    issue
  );

  const invalidateStudentQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['issue', issue.id] });
    queryClient.invalidateQueries({ queryKey: ['issues'] });
    queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['student-building-watch'] });
    queryClient.invalidateQueries({ queryKey: ['profile'] });
  };

  const editMutation = useMutation({
    mutationFn: async (payload: {
      title: string;
      description: string;
      category: string;
      location: string;
      priority: string;
    }) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetchWithAuth(`/api/issues/${issue.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update report');
      }

      return response.json();
    },
    onSuccess: () => {
      invalidateStudentQueries();
      setValidationError(null);
      setMode('idle');
      onUpdated?.();
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: async (reason?: string) => {
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const trimmedReason = reason?.trim();
      if (trimmedReason) {
        headers['Content-Type'] = 'application/json';
      }

      const response = await fetchWithAuth(`/api/issues/${issue.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers,
        ...(trimmedReason ? { body: JSON.stringify({ reason: trimmedReason }) } : {}),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to withdraw report');
      }

      return response.json();
    },
    onSuccess: () => {
      invalidateStudentQueries();
      setValidationError(null);
      setMode('idle');
      onWithdrawn?.();
    },
  });

  if (!canManage) {
    return null;
  }

  const hasCurrentCategory = reportableCategories.some((c) => c.value === category);
  const categoryOptions = hasCurrentCategory
    ? reportableCategories
    : [
        ...reportableCategories,
        {
          value: category,
          label: category,
          emoji: '🛠️',
          prefix: 'ISS',
          departmentId: null,
          departmentName: null,
          isOperational: true,
          isCore: false,
          isReportable: true,
        },
      ];

  const openEditForm = () => {
    setTitle(issue.title);
    setDescription(issue.description);
    setCategory(issue.category);
    setLocation(issue.location);
    setPriority(issue.priority || 'MEDIUM');
    setValidationError(null);
    editMutation.reset();
    setMode('edit');
  };

  const openWithdrawConfirm = () => {
    setWithdrawReason('');
    setValidationError(null);
    withdrawMutation.reset();
    setMode('withdraw');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const cleanLocation = location.trim();

    if (cleanTitle.length < 5 || cleanTitle.length > 100) {
      setValidationError('Title must be between 5 and 100 characters.');
      return;
    }
    if (cleanDescription.length < 10) {
      setValidationError('Description must be at least 10 characters.');
      return;
    }
    if (cleanLocation.length < 2) {
      setValidationError('Location must be at least 2 characters.');
      return;
    }

    setValidationError(null);
    editMutation.mutate({
      title: cleanTitle,
      description: cleanDescription,
      category,
      location: cleanLocation,
      priority,
    });
  };

  const activeError =
    validationError ||
    (editMutation.isError ? (editMutation.error as Error).message : null) ||
    (withdrawMutation.isError ? (withdrawMutation.error as Error).message : null);

  return (
    <section
      aria-label="Manage your report"
      className="rounded-lg border border-border bg-card p-5 shadow-[inset_0_1px_0_var(--specular-edge)] space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-[14px] font-bold text-foreground">Manage your report</h3>
          <p className="text-[12.5px] text-muted-foreground">
            You can fix details or withdraw this report while it is still waiting for triage.
          </p>
        </div>

        {mode === 'idle' && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openEditForm}
              className="gap-1.5"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Report
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openWithdrawConfirm}
              className="gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Withdraw Report
            </Button>
          </div>
        )}
      </div>

      {activeError && (
        <p role="alert" className="text-[12.5px] font-medium text-destructive">
          {activeError}
        </p>
      )}

      {mode === 'edit' && (
        <form onSubmit={handleSaveEdit} className="space-y-4 border-t border-border pt-4">
          <div className="space-y-1.5">
            <Label htmlFor="student-edit-title" className="text-[12.5px] font-medium">
              Title
            </Label>
            <Input
              id="student-edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="student-edit-category" className="text-[12.5px] font-medium">
                Category
              </Label>
              <select
                id="student-edit-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {categoryOptions.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="student-edit-priority" className="text-[12.5px] font-medium">
                Priority
              </Label>
              <select
                id="student-edit-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="student-edit-location" className="text-[12.5px] font-medium">
              Location
            </Label>
            <Input
              id="student-edit-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="student-edit-description" className="text-[12.5px] font-medium">
              Description
            </Label>
            <Textarea
              id="student-edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" disabled={editMutation.isPending} className="gap-1.5">
              {editMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Changes
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={editMutation.isPending}
              onClick={() => {
                setValidationError(null);
                setMode('idle');
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {mode === 'withdraw' && (
        <div className="space-y-3 border-t border-border pt-4">
          <p className="text-[13px] text-foreground">
            Withdraw this report? Because it has not been assigned yet, withdrawing it removes the ticket from campus queues.
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="student-withdraw-reason" className="text-[12px] font-medium text-muted-foreground">
              Reason (optional)
            </Label>
            <Input
              id="student-withdraw-reason"
              value={withdrawReason}
              onChange={(e) => setWithdrawReason(e.target.value)}
              maxLength={500}
              placeholder="e.g., Issue resolved on its own or submitted by mistake"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={withdrawMutation.isPending}
              onClick={() => withdrawMutation.mutate(withdrawReason)}
              className="gap-1.5"
            >
              {withdrawMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Withdraw
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={withdrawMutation.isPending}
              onClick={() => {
                setValidationError(null);
                setMode('idle');
              }}
            >
              Keep Report
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
