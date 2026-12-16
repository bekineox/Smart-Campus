'use client';

import { useEffect, useMemo, useState } from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { Loader2, Pencil, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';
import type { IssueDetailData } from './types';

export type EditablePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface EditIssuePayload {
  title: string;
  description: string;
  category: string;
  location: string;
  priority: EditablePriority;
}

interface EditIssueDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issue: Pick<
    IssueDetailData,
    'title' | 'description' | 'category' | 'location' | 'priority'
  >;
  isPending?: boolean;
  errorMessage?: string | null;
  onSubmit: (payload: EditIssuePayload) => Promise<unknown>;
}

const PRIORITY_OPTIONS: EditablePriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

function normalizePriority(value?: string | null): EditablePriority {
  if (value === 'LOW' || value === 'MEDIUM' || value === 'HIGH' || value === 'CRITICAL') {
    return value;
  }
  return 'MEDIUM';
}

export function EditIssueDialog({
  open,
  onOpenChange,
  issue,
  isPending = false,
  errorMessage = null,
  onSubmit,
}: EditIssueDialogProps) {
  const { allCategories, reportableCategories } = useIssueCategories();

  const [title, setTitle] = useState(issue.title);
  const [category, setCategory] = useState(issue.category);
  const [priority, setPriority] = useState<EditablePriority>(
    normalizePriority(issue.priority)
  );
  const [location, setLocation] = useState(issue.location);
  const [description, setDescription] = useState(issue.description);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(issue.title);
    setCategory(issue.category);
    setPriority(normalizePriority(issue.priority));
    setLocation(issue.location);
    setDescription(issue.description);
    setValidationError(null);
  }, [open, issue.title, issue.category, issue.priority, issue.location, issue.description]);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, { value: string; label: string }>(
      reportableCategories.map((c) => [c.value, { value: c.value, label: c.label }])
    );
    if (issue.category && !map.has(issue.category)) {
      const existing = allCategories.find((c) => c.value === issue.category);
      map.set(issue.category, {
        value: issue.category,
        label: existing?.label ?? issue.category.replaceAll('_', ' '),
      });
    }
    return Array.from(map.values());
  }, [allCategories, reportableCategories, issue.category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedLocation = location.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 5 || trimmedTitle.length > 100) {
      setValidationError('Title must be between 5 and 100 characters.');
      return;
    }
    if (trimmedLocation.length < 2) {
      setValidationError('Location must be at least 2 characters.');
      return;
    }
    if (trimmedDescription.length < 10) {
      setValidationError('Description must be at least 10 characters.');
      return;
    }

    setValidationError(null);
    try {
      await onSubmit({
        title: trimmedTitle,
        category,
        priority,
        location: trimmedLocation,
        description: trimmedDescription,
      });
      onOpenChange(false);
    } catch {
      // Error surfaced via errorMessage prop
    }
  };

  const activeError = validationError || errorMessage;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] transition-opacity data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-card p-6 shadow-xl outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <DialogPrimitive.Title className="text-base font-bold text-foreground">
                  Edit Ticket Details
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-xs text-muted-foreground">
                  Update the summary, category, priority, or location of this issue.
                </DialogPrimitive.Description>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close edit dialog"
              onClick={() => onOpenChange(false)}
              className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {activeError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {activeError}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="edit-issue-title" className="text-xs font-semibold text-foreground">
                Title
              </label>
              <Input
                id="edit-issue-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-issue-category"
                  className="text-xs font-semibold text-foreground"
                >
                  Category
                </label>
                <select
                  id="edit-issue-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                >
                  {categoryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-issue-priority"
                  className="text-xs font-semibold text-foreground"
                >
                  Priority
                </label>
                <select
                  id="edit-issue-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as EditablePriority)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-issue-location" className="text-xs font-semibold text-foreground">
                Location
              </label>
              <Input
                id="edit-issue-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-issue-description"
                className="text-xs font-semibold text-foreground"
              >
                Description
              </label>
              <textarea
                id="edit-issue-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isPending}>
                {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
