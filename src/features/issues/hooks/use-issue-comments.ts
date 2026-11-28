import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import type { CommentItem } from '@/features/issues/components/detail/types';

interface UseIssueCommentsProps {
  issueId: string;
  token: string | null | undefined;
  userId: string;
  userRole: string;
  userName: string;
}

const EMPTY_TYPING_USERS: { userId: string; userName: string }[] = [];
const noopNotifyTyping = () => {};

export function useIssueComments({
  issueId,
  token,
  userId,
  userRole,
  userName,
}: UseIssueCommentsProps) {
  const queryClient = useQueryClient();

  const { data: comments = [], isLoading } = useQuery<CommentItem[]>({
    queryKey: ['issue-comments', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/comments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch comments');
      return response.json();
    },
    enabled: !!token && !!issueId,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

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
      const response = await fetchWithAuth(`/api/issues/${issueId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content, imageUrl, isInternal }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to send comment');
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
      if (context?.previousComments) {
        queryClient.setQueryData(['issue-comments', issueId], context.previousComments);
      }
    },
    onSuccess: (createdComment) => {
      queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
        if (!old) return [createdComment];
        const cleaned = old.filter((c) => !c.isOptimistic && c.id !== createdComment.id);
        return [...cleaned, createdComment];
      });
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete comment');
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

  return {
    comments,
    isLoading,
    sendMutation,
    deleteMutation,
    typingUsers: EMPTY_TYPING_USERS,
    notifyTyping: noopNotifyTyping,
  };
}
