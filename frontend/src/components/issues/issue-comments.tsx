'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { useAuthToken, getUserIdFromToken, getUserRoleFromToken } from '@/lib/use-auth-token';
import { Button } from '@/components/ui/button';
<<<<<<< HEAD
import { Loader2, Send, MessageCircle, Trash2, Lock } from 'lucide-react';
=======
import {
  Loader2,
  Send,
  MessageCircle,
  Trash2,
  Paperclip,
  X,
  FileText,
  ArrowRight,
  Building2,
  User,
  MessageSquare,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b

export type CommentItem = {
  id: string;
  content: string;
  imageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  authorId: string;
<<<<<<< HEAD
  isInternal?: boolean;
=======
  isOptimistic?: boolean;
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
  author: {
    id: string;
    name: string;
    email: string;
    role: string;
    department?: string | null;
  };
};

export type SystemEvent = {
  id: string;
  createdAt: string;
  icon: 'create' | 'status' | 'assign-dept' | 'assign-staff' | 'worklog' | 'resolve' | 'verify';
  message: string;
  subtext?: string;
};

type TimelineItem =
  | { kind: 'comment'; data: CommentItem }
  | { kind: 'system'; data: SystemEvent };

function SystemLogEntry({ event }: { event: SystemEvent }) {
  const iconMap: Record<SystemEvent['icon'], React.ElementType> = {
    create: FileText,
    status: ArrowRight,
    'assign-dept': Building2,
    'assign-staff': User,
    worklog: MessageSquare,
    resolve: CheckCircle2,
    verify: Clock,
  };
  const Icon = iconMap[event.icon] ?? FileText;

  return (
    <div className="flex justify-center py-1">
      <div className="flex items-center gap-2 rounded-full bg-secondary/40 px-3 py-1.5 text-[12px] text-muted-foreground">
        <Icon className="h-3.5 w-3.5 flex-shrink-0" />
        <span className="font-medium">{event.message}</span>
        {event.subtext && (
          <span className="text-[11px] opacity-70">· {event.subtext}</span>
        )}
      </div>
    </div>
  );
}

function TypingIndicator({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  const text =
    names.length === 1
      ? `${names[0]} is typing...`
      : names.length === 2
      ? `${names[0]} and ${names[1]} are typing...`
      : `${names[0]} and ${names.length - 1} others are typing...`;
  return (
    <div className="flex items-center gap-2 text-[12px] text-muted-foreground py-1.5">
      <span className="flex gap-0.5">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
      </span>
      <span className="font-medium">{text}</span>
    </div>
  );
}

function renderMentions(text: string) {
  const parts = text.split(/(@\w+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('@')) {
      return (
        <span
          key={i}
          className="inline-flex items-center rounded bg-blue-500/10 px-1 py-0.5 text-[13px] font-medium text-blue-600"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

export default function IssueComments({
  issueId,
  systemEvents = [],
  className,
}: {
  issueId: string;
  systemEvents?: SystemEvent[];
  className?: string;
}) {
  const token = useAuthToken();
  const userId = useMemo(() => getUserIdFromToken(token), [token]);
  const userRole = useMemo(() => getUserRoleFromToken(token), [token]);
  const queryClient = useQueryClient();
  const [input, setInput] = useState('');
<<<<<<< HEAD
  const [isInternal, setIsInternal] = useState(false);
=======
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
  const [socket, setSocket] = useState<Socket | null>(null);
  const [typingUsers, setTypingUsers] = useState<{ userId: string; userName: string }[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetch('http://localhost:3001/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json() as Promise<{ name: string }>;
    },
    enabled: !!token,
  });

  // Fetch current user profile to use name in optimistic updates
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', token],
    queryFn: async () => {
      const response = await fetch('http://localhost:3001/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch profile');
      return response.json();
    },
    enabled: !!token,
  });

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
      newSocket.emit('join-issue-room', { issueId, role: userRole });
    });

    newSocket.on('new-comment', (comment: CommentItem) => {
      queryClient.setQueryData<CommentItem[]>(
        ['issue-comments', issueId],
        (old) => {
          if (!old) return [comment];
<<<<<<< HEAD
          if (old.some((c) => c.id === comment.id)) return old;
          // Filter out temporary optimistic comments when actual websocket event comes
          const filtered = old.filter((c) => !c.id.startsWith('temp-'));
          return [...filtered, comment];
=======
          // Remove any optimistic entries AND any duplicate with same real ID, then append
          const cleaned = old.filter(
            (c) => !c.isOptimistic && c.id !== comment.id
          );
          return [...cleaned, comment];
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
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

    newSocket.on('typing-start', ({ userId: uid, userName }: { userId: string; userName: string }) => {
      setTypingUsers((prev) => {
        if (prev.some((u) => u.userId === uid)) return prev;
        return [...prev, { userId: uid, userName }];
      });
    });

    newSocket.on('typing-stop', ({ userId: uid }: { userId: string }) => {
      setTypingUsers((prev) => prev.filter((u) => u.userId !== uid));
    });

    setSocket(newSocket);

    return () => {
<<<<<<< HEAD
      newSocket.emit('leave-issue-room', { issueId, role: userRole });
=======
      if (isTypingRef.current) {
        newSocket.emit('typing-stop', { issueId, userId });
      }
      newSocket.emit('leave-issue-room', issueId);
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
      newSocket.disconnect();
    };
  }, [token, issueId, userRole, queryClient]);

  // Auto-scroll to bottom when timeline changes
  const mergedTimeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    comments.forEach((c) =>
      items.push({ kind: 'comment', data: c })
    );
    systemEvents.forEach((e) =>
      items.push({ kind: 'system', data: e })
    );

    items.sort(
      (a, b) =>
        new Date(a.data.createdAt).getTime() -
        new Date(b.data.createdAt).getTime()
    );

    return items;
  }, [comments, systemEvents]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mergedTimeline.length]);

  const sendMutation = useMutation({
<<<<<<< HEAD
    mutationFn: async ({ content, isInternal }: { content: string; isInternal: boolean }) => {
=======
    mutationFn: async ({ content, imageUrl }: { content: string; imageUrl?: string | null }) => {
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
      const response = await fetch(
        `http://localhost:3001/api/issues/${issueId}/comments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
<<<<<<< HEAD
          body: JSON.stringify({ content, isInternal }),
=======
          body: JSON.stringify({ content, imageUrl }),
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
        }
      );
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to send comment');
      }
      return response.json();
    },
<<<<<<< HEAD
    onMutate: async ({ content, isInternal }) => {
      await queryClient.cancelQueries({ queryKey: ['issue-comments', issueId] });
      const previousComments = queryClient.getQueryData<CommentItem[]>(['issue-comments', issueId]);

      const tempId = `temp-${Date.now()}`;
      const tempComment = {
        id: tempId,
        content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        authorId: userId || '',
        isInternal,
        author: {
          id: userId || '',
          name: userProfile?.name || 'Me',
          email: '',
          role: userRole || 'STUDENT',
        },
        sending: true,
      };

      queryClient.setQueryData<CommentItem[]>(
        ['issue-comments', issueId],
        (old) => (old ? [...old, tempComment as any] : [tempComment as any])
      );

      return { previousComments, tempId };
    },
    onError: (err, newComment, context) => {
=======
    onMutate: async ({ content, imageUrl }) => {
      // Cancel any outgoing refetches to avoid overwriting our optimistic update
      await queryClient.cancelQueries({ queryKey: ['issue-comments', issueId] });

      // Snapshot the previous value
      const previousComments = queryClient.getQueryData<CommentItem[]>(['issue-comments', issueId]);

      // Optimistically add the new comment
      if (profile && userId) {
        const optimisticComment: CommentItem = {
          id: `temp-${Date.now()}`,
          content,
          imageUrl: imageUrl || undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          authorId: userId,
          isOptimistic: true,
          author: {
            id: userId,
            name: profile.name,
            email: '',
            role: userRole || 'STUDENT',
          },
        };

        queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
          return old ? [...old, optimisticComment] : [optimisticComment];
        });
      }

      // Return context to rollback if needed
      return { previousComments };
    },
    onError: (_err, _newComment, context) => {
      // Rollback to the previous state on error
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
      if (context?.previousComments) {
        queryClient.setQueryData(['issue-comments', issueId], context.previousComments);
      }
    },
<<<<<<< HEAD
    onSuccess: (data, variables, context) => {
      queryClient.setQueryData<CommentItem[]>(
        ['issue-comments', issueId],
        (old) => {
          if (!old) return [data];
          return old.map((c) => (c.id === context?.tempId ? data : c));
        }
      );
      setInput('');
=======
    onSuccess: () => {
      // Don't touch the cache here — the WebSocket "new-comment" handler
      // is the single source of truth for replacing the optimistic comment.
      // Just clean up typing indicator state.
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (isTypingRef.current) {
        isTypingRef.current = false;
        socket?.emit('typing-stop', { issueId, userId });
      }
    },
    onSettled: () => {
      // Safety net: if WebSocket is slow or missed the event,
      // refetch after a short delay to ensure consistency.
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
      }, 2000);
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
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
    return isOwnComment(comment) || userRole === 'ADMIN';
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    if (!socket || !issueId || !userId) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('typing-start', {
        issueId,
        userId,
        userName: profile?.name || 'Someone',
      });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit('typing-stop', { issueId, userId });
    }, 2000);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Only allow images for comments
    if (!file.type.startsWith('image/')) {
      alert('Only image files are allowed for comment attachments.');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:3001/api/issues/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload image');
      }

      const data = await response.json();
      if (Array.isArray(data) && data.length > 0 && data[0].url) {
        setPendingImageUrl(data[0].url);
      } else {
        throw new Error('Invalid upload response');
      }
    } catch (err) {
      alert((err as Error).message || 'Upload failed');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSend = () => {
    const content = input.trim();
    if (!content && !pendingImageUrl) return;
    sendMutation.mutate({ content: content || '', imageUrl: pendingImageUrl });
    // Clear input immediately — the optimistic comment is already in the list
    setInput('');
    setPendingImageUrl(null);
  };

  return (
    <section className={cn('rounded-xl border border-border bg-card p-6 shadow-sm', className)}>
      <div className="mb-4 flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-primary" />
        <h2 className="text-[15px] font-semibold text-foreground">
          Comments & Activity
        </h2>
        <span className="ml-auto rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          {mergedTimeline.length}
        </span>
      </div>

      <div className="mb-4 max-h-[520px] overflow-y-auto rounded-lg border border-border bg-secondary/20 p-4">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : mergedTimeline.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center opacity-80">
            <div className="mb-3 rounded-full bg-secondary/50 p-4">
              <MessageCircle className="h-6 w-6 text-muted-foreground opacity-60" />
            </div>
            <p className="text-[14px] font-semibold text-foreground">
              No activity yet
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Start the conversation by sending a message below!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
<<<<<<< HEAD
            {comments.map((comment) => (
              <div
                key={comment.id}
                className={`flex gap-3 transition-opacity duration-200 ${
                  isOwnComment(comment) ? 'flex-row-reverse' : 'flex-row'
                } ${(comment as any).sending ? 'opacity-60' : ''}`}
              >
=======
            {mergedTimeline.map((item) => {
              if (item.kind === 'system') {
                return (
                  <SystemLogEntry key={item.data.id} event={item.data} />
                );
              }

              const comment = item.data;
              const hasUrl = /https?:\/\/\S+/i.test(comment.content);

              return (
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
                <div
                  key={comment.id}
                  className={`flex gap-3 ${
                    isOwnComment(comment) ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
<<<<<<< HEAD
                  {comment.author.name.charAt(0).toUpperCase()}
                </div>
                <div
                  className={`max-w-[80%] rounded-xl px-4 py-2.5 ${
                    comment.isInternal
                      ? 'bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-100'
                      : isOwnComment(comment)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border border-border'
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2">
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
                    {comment.isInternal && (
                      <span className="flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider">
                        <Lock className="h-2.5 w-2.5" /> Internal
                      </span>
                    )}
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
=======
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
                    className={`max-w-[80%] rounded-xl px-4 py-2.5 transition-shadow hover:shadow-sm ${
                      isOwnComment(comment)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card border border-border hover:border-primary/20'
                    } ${comment.isOptimistic ? 'opacity-60' : ''}`}
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-2">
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
                      {(comment.author.department || comment.author.role === 'STAFF') && (
                        <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-600">
                          {comment.author.department || 'Staff'}
                        </span>
                      )}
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
                    <div className="space-y-1">
                      <p className="text-[13px] leading-relaxed whitespace-pre-wrap">
                        {renderMentions(comment.content)}
                      </p>
                      {comment.imageUrl && (
                        <a
                          href={comment.imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 block"
                        >
                          <img
                            src={comment.imageUrl}
                            alt="Attachment"
                            className="max-h-[200px] max-w-full rounded-lg object-cover border border-border/50"
                          />
                        </a>
                      )}
                      {hasUrl && !comment.imageUrl && (
                        <div className="flex items-center gap-1 text-[11px] opacity-70">
                          <Paperclip className="h-3 w-3" />
                          <span>Contains attachment link</span>
                        </div>
                      )}
                    </div>
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

<<<<<<< HEAD
      {(userRole === 'STAFF' || userRole === 'ADMIN') && (
        <div className="mb-2 flex items-center gap-2">
          <label className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isInternal}
              onChange={(e) => setIsInternal(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-input bg-background text-primary focus:ring-1 focus:ring-ring"
            />
            <Lock className="h-3.5 w-3.5 text-amber-500" />
            <span>Internal Note (Staff only)</span>
          </label>
        </div>
      )}

      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (input.trim() && !sendMutation.isPending) {
                sendMutation.mutate({ content: input.trim(), isInternal });
              }
            }
          }}
          placeholder="Type a message... (Shift+Enter for new line)"
          rows={2}
          className="flex-1 resize-none rounded-lg border border-input bg-background p-3 text-[13px] outline-none focus:ring-1 focus:ring-ring"
        />
        <Button
          onClick={() => {
            if (input.trim()) sendMutation.mutate({ content: input.trim(), isInternal });
          }}
          disabled={!input.trim() || sendMutation.isPending}
          className="h-auto px-4"
        >
          {sendMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
=======
      <TypingIndicator names={typingUsers.map((u) => u.userName)} />

      <div className="flex gap-2">
        <div className="flex flex-1 flex-col gap-2">
          {pendingImageUrl && (
            <div className="relative inline-block w-fit">
              <img
                src={pendingImageUrl}
                alt="Pending upload"
                className="h-20 w-20 rounded-lg object-cover border border-border"
              />
              <button
                onClick={() => setPendingImageUrl(null)}
                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm"
                title="Remove image"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
          )}
          <div className="flex gap-2">
            <textarea
              value={input}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if ((input.trim() || pendingImageUrl) && !sendMutation.isPending && !isUploading) {
                    handleSend();
                  }
                }
              }}
              placeholder="Type a message... (Shift+Enter for new line)"
              rows={2}
              className="flex-1 resize-none rounded-lg border border-input bg-background p-3 text-[13px] outline-none focus:ring-1 focus:ring-ring"
            />
            <div className="flex flex-col gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading || sendMutation.isPending}
                className="h-10 w-10"
                title="Attach image"
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Paperclip className="h-4 w-4" />
                )}
              </Button>
              <Button
                onClick={handleSend}
                disabled={(!input.trim() && !pendingImageUrl) || sendMutation.isPending || isUploading}
                className="h-10 w-10 px-0"
              >
                {sendMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
      {sendMutation.isError && (
        <p className="mt-2 text-[12px] text-destructive">
          {(sendMutation.error as Error).message}
        </p>
      )}
    </section>
  );
}
