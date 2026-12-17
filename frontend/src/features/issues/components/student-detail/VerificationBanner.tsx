'use client';

import { useState } from 'react';
import { HelpCircle, Star, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { readApiErrorMessage } from '@/lib/api-error';
import { InlineErrorAlert } from '@/components/ui/feedback/error-state';
import { useToast } from '@/components/providers/toast-provider';

interface VerificationBannerProps {
  issueId: string;
  token?: string | null;
}

type CachedIssue = { status?: string; [key: string]: unknown };

export function VerificationBanner({ issueId, token }: VerificationBannerProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [showReasonForm, setShowReasonForm] = useState(false);
  const [reason, setReason] = useState('');
  const [rating, setRating] = useState(5);
  const [resolutionFeedback, setResolutionFeedback] = useState('');

  const verifyMutation = useMutation({
    mutationFn: async (data: { resolved: boolean; reason?: string; rating?: number; feedback?: string }) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token && token !== '__smart_campus_cookie_auth__') {
        headers.Authorization = `Bearer ${token}`;
      }
      const response = await fetchWithAuth(`/api/issues/${issueId}/verify`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to verify issue'));
      }
      return response.json();
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ['issue', issueId] });
      const previous = queryClient.getQueryData<CachedIssue>(['issue', issueId]);
      queryClient.setQueryData<CachedIssue>(['issue', issueId], (current) =>
        current
          ? { ...current, status: variables.resolved ? 'RESOLVED' : 'IN_PROGRESS' }
          : current,
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(['issue', issueId], context.previous);
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['student-building-watch'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setShowReasonForm(false);
      setReason('');
      toast.success(
        variables.resolved
          ? 'Thanks — this issue is now marked resolved'
          : 'Feedback submitted — the issue was reopened',
      );
    },
  });

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-lg p-5 space-y-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
          <HelpCircle className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-[15px] font-bold text-foreground">Has your issue been resolved?</h3>
          <p className="text-[13px] text-muted-foreground mt-1">
            The maintenance department has marked this issue as fixed. Please verify if it is working.
          </p>
        </div>
      </div>

      {!showReasonForm ? (
        <div className="pl-13 space-y-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-muted-foreground">Rate your satisfaction</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Rate ${star} out of 5 stars`}
                  aria-pressed={rating === star}
                  onClick={() => setRating(star)}
                  className="rounded-sm text-amber-700 dark:text-amber-400 hover:scale-110 transition-transform duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Star
                    className="h-5 w-5"
                    fill={rating >= star ? 'currentColor' : 'none'}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-muted-foreground">Feedback explanation (optional)</span>
            <input
              type="text"
              value={resolutionFeedback}
              onChange={(e) => setResolutionFeedback(e.target.value)}
              placeholder="e.g. Problem solved quickly."
              className="w-full max-w-md h-9 px-3 rounded-lg border border-input bg-card text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => verifyMutation.mutate({ resolved: true, rating, feedback: resolutionFeedback })}
              disabled={verifyMutation.isPending}
              className="h-9 rounded-lg px-4 text-[13px] font-semibold"
            >
              {verifyMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
              Yes, Resolved
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                verifyMutation.reset();
                setShowReasonForm(true);
              }}
              className="h-9 rounded-lg px-4 text-[13px] font-semibold border-border hover:bg-secondary cursor-pointer"
            >
              No, Still Broken
            </Button>
          </div>
          <InlineErrorAlert
            message={verifyMutation.isError ? (verifyMutation.error as Error).message : null}
            onDismiss={() => verifyMutation.reset()}
          />
        </div>
      ) : (
        <div className="pl-13 space-y-3 max-w-md">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-muted-foreground">Reason / Feedback</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Water is still unavailable."
              className="w-full min-h-[80px] p-3 rounded-lg border border-input bg-card text-[13px] focus:outline-none focus:ring-1 focus:ring-ring resize-none"
              required
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => {
                if (!reason.trim()) return;
                verifyMutation.mutate({ resolved: false, reason });
              }}
              disabled={!reason.trim() || verifyMutation.isPending}
              className="h-8 rounded-lg px-3 text-[12px] font-semibold"
            >
              {verifyMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
              Submit Feedback
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                verifyMutation.reset();
                setShowReasonForm(false);
              }}
              className="h-8 rounded-lg px-3 text-[12px]"
            >
              Cancel
            </Button>
          </div>
          <InlineErrorAlert
            message={verifyMutation.isError ? (verifyMutation.error as Error).message : null}
            onDismiss={() => verifyMutation.reset()}
          />
        </div>
      )}
    </div>
  );
}
