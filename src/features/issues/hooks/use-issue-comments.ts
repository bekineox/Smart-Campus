import { useEffect, useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { fetchWithAuth } from '@/lib/api';
import type { CommentItem } from '@/features/issues/components/detail/types';

interface UseIssueCommentsProps {
  issueId: string;
  token: string | null | undefined;
  userId: string;
  userRole: string;
  userName: string;
}

export function useIssueComments({
  issueId,
  token,
  userId,
  userRole,
  userName,
}: UseIssueCommentsProps) {
  const queryClient = useQueryClient();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [typingUsers, setTypingUsers] = useState<{ userId: string; userName: string }[]>([]);
  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
  });

  useEffect(() => {
    if (!token || !issueId) return;

    const newSocket = io('/comments', {
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      newSocket.emit('join-issue-room', { issueId, role: userRole });
    });

    newSocket.on('new-comment', (comment: CommentItem) => {
      queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
        if (!old) return [comment];
        const cleaned = old.filter((c) => !c.isOptimistic && c.id !== comment.id);
        return [...cleaned, comment];
      });
    });

    newSocket.on('delete-comment', ({ commentId }: { commentId: string }) => {
      queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
        if (!old) return [];
        return old.filter((c) => c.id !== commentId);
      });
    });

    newSocket.on('typing-start', ({ userId: uid, userName: uName }: { userId: string; userName: string }) => {
      setTypingUsers((prev) => {
        if (prev.some((u) => u.userId === uid)) return prev;
        return [...prev, { userId: uid, userName: uName }];
      });
    });

    newSocket.on('typing-stop', ({ userId: uid }: { userId: string }) => {
      setTypingUsers((prev) => prev.filter((u) => u.userId !== uid));
    });

    setSocket(newSocket);

    return () => {
      if (isTypingRef.current) {
        newSocket.emit('typing-stop', { issueId, userId });
      }
      newSocket.emit('leave-issue-room', { issueId, role: userRole });
      newSocket.disconnect();
    };
  }, [token, issueId, userRole, userId, queryClient]);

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
      return response.json();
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
    onSuccess: () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (isTypingRef.current) {
        isTypingRef.current = false;
        socket?.emit('typing-stop', { issueId, userId });
      }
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
  });

  const notifyTyping = () => {
    if (!socket || !userId) return;
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing-start', { issueId, userId, userName });
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit('typing-stop', { issueId, userId });
    }, 2000);
  };

  return {
    comments,
    isLoading,
    sendMutation,
    deleteMutation,
    typingUsers,
    notifyTyping,
  };
}
