'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { useAuthToken, getUserIdFromToken, getUserRoleFromToken } from '@/lib/use-auth-token';
import { Button } from '@/components/ui/button';
import { Loader2, Send, MessageCircle, Trash2 } from 'lucide-react';

export type CommentItem = {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  authorId: string;
  author: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
};

export default function IssueComments({ issueId }: { issueId: string }) {
  const token = useAuthToken();
  const userId = useMemo(() => getUserIdFromToken(token), [token]);
  const userRole = useMemo(() => getUserRoleFromToken(token), [token]);
  const queryClient = useQueryClient();
  const [input, setInput] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: comments = [], isLoading } = useQuery<CommentItem[]>({
    queryKey: ['issue-comments', issueId],
    queryFn: async () => {
      const response = await fetch(
        `http://localhost:3001/api/issues/${issueId}/comments`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error('Failed to fetch comments');
      return response.json();
    },
    enabled: !!token && !!issueId,
  });

  // Connect to WebSocket
  useEffect(() => {
    if (!token || !issueId) return;

    const newSocket = io('http://localhost:3001/comments', {
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      newSocket.emit('join-issue-room', issueId);
    });

    newSocket.on('new-comment', (comment: CommentItem) => {
      queryClient.setQueryData<CommentItem[]>(
        ['issue-comments', issueId],
        (old) => {
          if (!old) return [comment];
          if (old.some((c) => c.id === comment.id)) return old;
          return [...old, comment];
        }
      );
    });

    newSocket.on('delete-comment', ({ commentId }: { commentId: string }) => {
      queryClient.setQueryData<CommentItem[]>(
        ['issue-comments', issueId],
        (old) => {
          if (!old) return [];
          return old.filter((c) => c.id !== commentId);
        }
      );
    });

    setSocket(newSocket);

    return () => {
      newSocket.emit('leave-issue-room', issueId);
      newSocket.disconnect();
    };
  }, [token, issueId, queryClient]);

  // Auto-scroll to bottom when comments change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments.length]);

  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await fetch(
        `http://localhost:3001/api/issues/${issueId}/comments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ content }),
        }
      );
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to send comment');
      }
      return response.json();
    },
    onSuccess: () => {
      setInput('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const response = await fetch(
        `http://localhost:3001/api/issues/${issueId}/comments/${commentId}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete comment');
      }
      return response.json();
    },
  });

  const formatTime = (dateString: string) =>
    new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

  const isOwnComment = (comment: CommentItem) => comment.authorId === userId;
  const isAdmin = (comment: CommentItem) => comment.author.role === 'ADMIN';

  const canDelete = (comment: CommentItem) => {
    // Authors can delete their own comments; admins can delete any comment
    return isOwnComment(comment) || userRole === 'ADMIN';
  };

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-primary" />
        <h2 className="text-[15px] font-semibold text-foreground">Comments & Collaboration</h2>
        <span className="ml-auto rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          {comments.length}
        </span>
      </div>

      <div className="mb-4 max-h-[400px] overflow-y-auto rounded-lg border border-border bg-secondary/20 p-4">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : comments.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-[13px] font-medium text-muted-foreground">
              No comments yet. Start the conversation!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className={`flex gap-3 ${
                  isOwnComment(comment) ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <div
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                    isAdmin(comment)
                      ? 'bg-rose-500'
                      : comment.author.role === 'STAFF'
                      ? 'bg-amber-500'
                      : 'bg-primary'
                  }`}
                >
                  {comment.author.name.charAt(0).toUpperCase()}
                </div>
                <div
                  className={`max-w-[80%] rounded-xl px-4 py-2.5 ${
                    isOwnComment(comment)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border border-border'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-[12px] font-semibold">
                      {comment.author.name}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        isAdmin(comment)
                          ? 'bg-rose-500/20 text-rose-600'
                          : comment.author.role === 'STAFF'
                          ? 'bg-amber-500/20 text-amber-600'
                          : 'bg-primary/20 text-primary'
                      }`}
                    >
                      {comment.author.role.toLowerCase()}
                    </span>
                    <span className="text-[10px] opacity-70">
                      {formatTime(comment.createdAt)}
                    </span>
                    {canDelete(comment) && (
                      <button
                        onClick={() => deleteMutation.mutate(comment.id)}
                        disabled={deleteMutation.isPending}
                        className="ml-auto opacity-60 hover:opacity-100 transition-opacity"
                        title="Delete comment"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-[13px] leading-relaxed whitespace-pre-wrap">
                    {comment.content}
                  </p>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (input.trim() && !sendMutation.isPending) {
                sendMutation.mutate(input.trim());
              }
            }
          }}
          placeholder="Type a message... (Shift+Enter for new line)"
          rows={2}
          className="flex-1 resize-none rounded-lg border border-input bg-background p-3 text-[13px] outline-none focus:ring-1 focus:ring-ring"
        />
        <Button
          onClick={() => {
            if (input.trim()) sendMutation.mutate(input.trim());
          }}
          disabled={!input.trim() || sendMutation.isPending}
          className="h-auto px-4"
        >
          {sendMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>
      {sendMutation.isError && (
        <p className="mt-2 text-[12px] text-destructive">
          {(sendMutation.error as Error).message}
        </p>
      )}
    </section>
  );
}
