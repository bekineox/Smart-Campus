'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { readApiErrorMessage } from '@/lib/api-error';
import { cn, formatRelativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { InlineErrorAlert } from '@/components/ui/feedback/error-state';
import { useToast } from '@/components/providers/toast-provider';
import { CategoryIconBadge } from '@/features/issues/components/category-icon';

export interface PendingVerificationIssue {
  id: string;
  title: string;
  category?: string | null;
  location?: string | null;
  afterImageUrl?: string | null;
  updatedAt?: string | null;
  departmentName?: string | null;
}

interface NeedsVerificationBannerProps {
  items: PendingVerificationIssue[];
  onFilterPending?: () => void;
  className?: string;
}

const QUICK_REOPEN_REASONS = [
  'Still broken',
  'Only partially fixed',
  'Issue returned',
];

function PendingVerificationRow({ item }: { item: PendingVerificationIssue }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [resolutionFeedback, setResolutionFeedback] = useState('');
  const [reopening, setReopening] = useState(false);
  const [reason, setReason] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedAction, setCompletedAction] = useState<'verified' | 'reopened' | null>(null);

  const mutation = useMutation({
    mutationFn: async (payload: {
      resolved: boolean;
      rating?: number;
      feedback?: string;
      reason?: string;
    }) => {
      const response = await fetchWithAuth(`/api/issues/${item.id}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to submit verification'));
      }
      return response.json();
    },
    onSuccess: (_data, variables) => {
      setErrorMessage(null);
      setCompletedAction(variables.resolved ? 'verified' : 'reopened');
      setReopening(false);
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      queryClient.invalidateQueries({ queryKey: ['issue', item.id] });
      queryClient.invalidateQueries({ queryKey: ['student-building-watch'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success(
        variables.resolved
          ? `Verified fixed: ${item.title}`
          : `Reopened: ${item.title}`,
      );
    },
    onError: (err: Error) => {
      setErrorMessage(err.message || 'Could not update verification status.');
    },
  });

  return (
    <div className="rounded-lg border border-border/90 bg-card p-3.5 shadow-2xs transition-colors">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Issue summary + link */}
        <div className="flex min-w-0 items-start gap-3">
          {item.afterImageUrl ? (
            <Link
              href={`/student/issues/${item.id}`}
              className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md border border-border bg-muted"
            >
              <img
                src={item.afterImageUrl}
                alt={`Completion proof for ${item.title}`}
                className="h-full w-full object-cover"
              />
            </Link>
          ) : (
            <CategoryIconBadge
              category={item.category || 'GENERAL'}
              size="md"
              className="mt-0.5"
            />
          )}

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/student/issues/${item.id}`}
                className="text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline truncate"
              >
                {item.title}
              </Link>
              {item.afterImageUrl && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[12px] font-medium text-emerald-700 dark:text-emerald-300">
                  <Camera className="h-3 w-3" aria-hidden="true" />
                  Proof attached
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-muted-foreground">
              {item.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {item.location}
                </span>
              )}
              {item.departmentName && <span>{item.departmentName}</span>}
              {item.updatedAt && <span>Completed {formatRelativeTime(item.updatedAt)}</span>}
              <Link
                href={`/student/issues/${item.id}`}
                className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
              >
                Inspect proof
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* 1-tap actions */}
        {completedAction ? (
          <div className="inline-flex items-center gap-1.5 self-start rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[12px] font-semibold text-emerald-700 dark:text-emerald-300 lg:self-center">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {completedAction === 'verified'
              ? `Verified fixed (${rating}★)`
              : 'Reopened for repair'}
          </div>
        ) : !reopening ? (
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-0.5 rounded-md border border-border bg-secondary/40 px-2 py-1"
              role="group"
              aria-label={`Rate fix for ${item.title}`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} out of 5 stars`}
                  aria-pressed={rating === star}
                  className="cursor-pointer p-0.5 text-amber-700 dark:text-amber-400 transition-transform hover:scale-110"
                >
                  <Star
                    className="h-4 w-4"
                    fill={rating >= star ? 'currentColor' : 'none'}
                  />
                </button>
              ))}
            </div>

            <input
              type="text"
              value={resolutionFeedback}
              onChange={(e) => setResolutionFeedback(e.target.value)}
              placeholder="Optional feedback (e.g. Problem solved quickly)"
              aria-label={`Satisfaction feedback for ${item.title}`}
              maxLength={500}
              className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-[12px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring sm:w-52"
            />

            <Button
              type="button"
              size="sm"
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate({
                  resolved: true,
                  rating,
                  ...(resolutionFeedback.trim()
                    ? { feedback: resolutionFeedback.trim() }
                    : {}),
                })
              }
              className="h-8 gap-1.5 px-3 text-[12px] font-semibold"
            >
              {mutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Verify Fixed ({rating}★)
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => {
                setErrorMessage(null);
                setReopening(true);
              }}
              className="h-8 gap-1.5 border-border px-3 text-[12px] font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reopen Fix
            </Button>
          </div>
        ) : null}
      </div>

      {/* Inline 1-tap Reopen picker */}
      {reopening && !completedAction && (
        <div className="mt-3 space-y-2.5 border-t border-border/70 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[12px] font-semibold text-muted-foreground mr-1">
              Quick reason:
            </span>
            {QUICK_REOPEN_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors cursor-pointer',
                  reason === preset
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-border bg-secondary/40 text-muted-foreground hover:text-foreground'
                )}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe what is still unresolved (optional or pick above)"
              aria-label={`Reopen reason for ${item.title}`}
              className="h-8 flex-1 rounded-md border border-input bg-background px-2.5 text-[12px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() =>
                  mutation.mutate({
                    resolved: false,
                    reason: reason.trim() || 'Still not working after repair',
                  })
                }
                className="h-8 border-amber-500/40 bg-amber-500/10 px-3 text-[12px] font-semibold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
              >
                {mutation.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                Confirm Reopen
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={mutation.isPending}
                onClick={() => {
                  setReopening(false);
                  setReason('');
                  setErrorMessage(null);
                }}
                className="h-8 px-2.5 text-[12px]"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      <InlineErrorAlert
        message={errorMessage}
        className="mt-2 py-1.5 text-[12px]"
        onDismiss={() => setErrorMessage(null)}
      />
    </div>
  );
}

export function NeedsVerificationBanner({
  items,
  onFilterPending,
  className,
}: NeedsVerificationBannerProps) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <section
      role="region"
      aria-label="Issues needing your verification"
      className={cn(
        'rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] p-4 shadow-[inset_0_1px_0_var(--specular-edge)] space-y-3 dark:border-teal-400/35 dark:bg-teal-500/[0.08]',
        className
      )}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-status-verification)] text-[var(--color-status-verification-fg)]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-[14.5px] font-bold text-foreground">
              Needs Your Verification ({items.length})
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Maintenance marked {items.length === 1 ? 'this report' : 'these reports'} complete. Verify fixed with a quick rating or reopen if the issue persists.
            </p>
          </div>
        </div>

        {onFilterPending && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onFilterPending}
            className="shrink-0 border-primary/30 bg-card text-primary hover:bg-accent/70 hover:text-accent-foreground dark:border-teal-400/35 dark:text-sky-300 dark:hover:bg-teal-500/15"
          >
            Filter pending tab
          </Button>
        )}
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <PendingVerificationRow key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
