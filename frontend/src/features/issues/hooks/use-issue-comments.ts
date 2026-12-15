import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { readApiErrorMessage } from '@/lib/api-error';
import type { CommentItem } from '@/features/issues/components/detail/types';
import type { MentionCandidate } from '@/features/issues/utils/comment-mentions';

interface UseIssueCommentsProps {
  issueId: string;
  token?: string | null;
  userId: string;
  userRole: string;
  userName: string;
}

const COOKIE_AUTH_MARKER = '__smart_campus_cookie_auth__';

function buildAuthHeaders(
  token: string | null | undefined,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  if (token && token !== COOKIE_AUTH_MARKER) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export interface TypingUser {
  userId: string;
  userName: string;
}

const TYPING_POLL_INTERVAL_MS = 2_500;
const TYPING_THROTTLE_MS = 2_000;

export function useIssueComments({
  issueId,
  token,
  userId,
  userRole,
  userName,
}: UseIssueCommentsProps) {
  const queryClient = useQueryClient();
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const lastTypingSentAtRef = useRef<number>(0);
  const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasAuth = token !== null;

  const {
    data: comments = [],
    isLoading,
    error: commentsQueryError,
  } = useQuery<CommentItem[]>({
    queryKey: ['issue-comments', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/comments`, {
        credentials: 'include',
        headers: buildAuthHeaders(token),
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to fetch comments'));
      }
      return response.json();
    },
    enabled: Boolean(hasAuth && issueId),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

  const { data: mentionData } = useQuery<{ candidates: MentionCandidate[] }>({
    queryKey: ['issue-mentions', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/mentions`, {
        credentials: 'include',
        headers: buildAuthHeaders(token),
      });
      if (!response.ok) return { candidates: [] };
      return response.json();
    },
    enabled: Boolean(hasAuth && issueId),
    staleTime: 60_000,
  });

  const postTypingState = useCallback(
    async (isTyping: boolean, isInternal = false) => {
      if (!hasAuth || !issueId) return;
      try {
        await fetchWithAuth(`/api/issues/${issueId}/typing`, {
          method: 'POST',
          credentials: 'include',
          headers: buildAuthHeaders(token, { 'Content-Type': 'application/json' }),
          body: JSON.stringify({ isTyping, isInternal }),
        });
      } catch {
        // Non-fatal ephemeral indicator
      }
    },
    [hasAuth, issueId, token]
  );

  const notifyTyping = useCallback(
    (options?: { isInternal?: boolean; isTyping?: boolean }) => {
      if (!hasAuth || !issueId) return;
      const isTyping = options?.isTyping ?? true;
      const isInternal = Boolean(options?.isInternal);

      if (!isTyping) {
        if (typingStopTimerRef.current) {
          clearTimeout(typingStopTimerRef.current);
          typingStopTimerRef.current = null;
        }
        lastTypingSentAtRef.current = 0;
        void postTypingState(false, isInternal);
        return;
      }

      const now = Date.now();
      if (now - lastTypingSentAtRef.current >= TYPING_THROTTLE_MS) {
        lastTypingSentAtRef.current = now;
        void postTypingState(true, isInternal);
      }

      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
      }
      typingStopTimerRef.current = setTimeout(() => {
        lastTypingSentAtRef.current = 0;
        void postTypingState(false, isInternal);
      }, 3_500);
    },
    [hasAuth, issueId, postTypingState]
  );

  useEffect(() => {
    if (!hasAuth || !issueId) {
      setTypingUsers([]);
      return;
    }

    let cancelled = false;
    let fetching = false;

    const pollTyping = async () => {
      if (cancelled || fetching) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      fetching = true;
      try {
        const res = await fetchWithAuth(`/api/issues/${issueId}/typing`, {
          credentials: 'include',
          headers: buildAuthHeaders(token),
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { typingUsers?: TypingUser[] };
        if (!cancelled && Array.isArray(data.typingUsers)) {
          setTypingUsers(data.typingUsers);
        }
      } catch {
        // Ignore transient polling failures
      } finally {
        fetching = false;
      }
    };

    void pollTyping();
    const intervalId = window.setInterval(pollTyping, TYPING_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
    };
  }, [issueId, token]);

  const sendMutation = useMutation({
    mutationFn: async ({
      content,
      imageUrl,
      isInternal,
    }: {
      content: string;
      imageUrl?: string | null;
      isInternal?: boolean;
    }) => {
      notifyTyping({ isTyping: false, isInternal });
      const response = await fetchWithAuth(`/api/issues/${issueId}/comments`, {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ content, imageUrl, isInternal }),
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to send comment'));
      }
      return response.json() as Promise<CommentItem>;
    },
    onMutate: async ({ content, imageUrl, isInternal }) => {
      await queryClient.cancelQueries({ queryKey: ['issue-comments', issueId] });
      const previousComments = queryClient.getQueryData<CommentItem[]>(['issue-comments', issueId]);

      if (userName && userId) {
        const tempId = `temp-${Date.now()}`;
        const optimisticComment: CommentItem = {
          id: tempId,
          content,
          imageUrl: imageUrl || undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          authorId: userId,
          isOptimistic: true,
          isInternal,
          author: {
            id: userId,
            name: userName,
            email: '',
            role: userRole || 'STUDENT',
          },
        };

        queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
          return old ? [...old, optimisticComment] : [optimisticComment];
        });
        return { previousComments, tempId };
      }
      return { previousComments };
    },
    onError: (_err, _newComment, context) => {
      if (context?.previousComments !== undefined) {
        queryClient.setQueryData(['issue-comments', issueId], context.previousComments);
      } else if (context?.tempId) {
        queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) =>
          old ? old.filter((c) => c.id !== context.tempId) : []
        );
      }
    },
    onSuccess: (createdComment) => {
      queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
        if (!old) return [createdComment];
        const cleaned = old.filter((c) => !c.isOptimistic && c.id !== createdComment.id);
        return [...cleaned, createdComment];
      });
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issue-mentions', issueId] });
    },
  });

  const editMutation = useMutation({
    mutationFn: async ({
      commentId,
      content,
      imageUrl,
    }: {
      commentId: string;
      content: string;
      imageUrl?: string | null;
    }) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/comments/${commentId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: buildAuthHeaders(token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          content,
          ...(imageUrl !== undefined ? { imageUrl } : {}),
        }),
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to edit comment'));
      }
      return response.json() as Promise<CommentItem>;
    },
    onSuccess: (updatedComment) => {
      queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
        if (!old) return [updatedComment];
        return old.map((c) => (c.id === updatedComment.id ? updatedComment : c));
      });
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/comments/${commentId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: buildAuthHeaders(token),
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to delete comment'));
      }
      return response.json();
    },
    onSuccess: (_data, commentId) => {
      queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
        if (!old) return [];
        return old.filter((c) => c.id !== commentId);
      });
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
    },
  });

  const commentError =
    sendMutation.error instanceof Error
      ? sendMutation.error.message
      : editMutation.error instanceof Error
        ? editMutation.error.message
        : deleteMutation.error instanceof Error
          ? deleteMutation.error.message
          : commentsQueryError instanceof Error
            ? commentsQueryError.message
            : null;

  const clearCommentError = useCallback(() => {
    sendMutation.reset();
    editMutation.reset();
    deleteMutation.reset();
  }, [sendMutation, editMutation, deleteMutation]);

  return {
    comments,
    mentionCandidates: mentionData?.candidates ?? [],
    isLoading,
    sendMutation,
    editMutation,
    deleteMutation,
    commentError,
    clearCommentError,
    typingUsers,
    notifyTyping,
  };
}
