'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { useAuthToken, getUserIdFromToken, getUserRoleFromToken } from '@/lib/use-auth-token';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  Send,
  MessageCircle,
  Trash2,
  Lock,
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

export type CommentItem = {
  id: string;
  content: string;
  imageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  authorId: string;
  isInternal?: boolean;
  isOptimistic?: boolean;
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
  const [isInternal, setIsInternal] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [typingUsers, setTypingUsers] = useState<{ userId: string; userName: string }[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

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
          // Remove any optimistic entries AND any duplicate with same real ID, then append
          const cleaned = old.filter(
            (c) => !c.isOptimistic && c.id !== comment.id
          );
          return [...cleaned, comment];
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
      if (isTypingRef.current) {
        newSocket.emit('typing-stop', { issueId, userId });
      }
      newSocket.emit('leave-issue-room', { issueId, role: userRole });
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
    const container = chatContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [mergedTimeline.length]);

  const sendMutation = useMutation({
    mutationFn: async ({ content, imageUrl, isInternal }: { content: string; imageUrl?: string | null; isInternal?: boolean }) => {
      const response = await fetch(
        `http://localhost:3001/api/issues/${issueId}/comments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ content, imageUrl, isInternal }),
        }
      );
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to send comment');
      }
      return response.json();
    },
    onMutate: async ({ content, imageUrl, isInternal }) => {
      // Cancel any outgoing refetches to avoid overwriting our optimistic update
      await queryClient.cancelQueries({ queryKey: ['issue-comments', issueId] });

      // Snapshot the previous value
      const previousComments = queryClient.getQueryData<CommentItem[]>(['issue-comments', issueId]);

      // Optimistically add the new comment
      if (profile && userId) {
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
            name: profile.name,
            email: '',
            role: userRole || 'STUDENT',
          },
        };

        queryClient.setQueryData<CommentItem[]>(['issue-comments', issueId], (old) => {
          return old ? [...old, optimisticComment] : [optimisticComment];
        });
        return { previousComments, tempId };
      }

      // Return context to rollback if needed
      return { previousComments };
    },
    onError: (_err, _newComment, context) => {
      // Rollback to the previous state on error
      if (context?.previousComments) {
        queryClient.setQueryData(['issue-comments', issueId], context.previousComments);
      }
    },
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
      // No-op: WebSocket 'new-comment' handler is the single source of truth.
      // Avoid invalidating the query here as it causes a jarring full re-render.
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
    sendMutation.mutate({ content: content || '', imageUrl: pendingImageUrl, isInternal });
    // Clear input immediately — the optimistic comment is already in the list
    setInput('');
    setPendingImageUrl(null);
  };

  return (
    <section className={cn('flex flex-col rounded-xl border border-border bg-card shadow-sm h-[600px] overflow-hidden', className)}>
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3 border-b border-border bg-card shrink-0">
        <MessageCircle className="h-5 w-5 text-primary" />
        <h2 className="text-[15px] font-semibold text-foreground">
          Comments & Activity
        </h2>
        <span className="ml-auto rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          {mergedTimeline.length}
        </span>
      </div>

      {/* Chat area */}
      <div ref={chatContainerRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4" style={{ backgroundColor: 'color-mix(in srgb, var(--secondary) 40%, transparent)' }}>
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
          <div className="space-y-2">
            {mergedTimeline.map((item) => {
              if (item.kind === 'system') {
                return (
                  <SystemLogEntry key={item.data.id} event={item.data} />
                );
              }

              const comment = item.data;
              const own = isOwnComment(comment);
              const hasUrl = /https?:\/\/\S+/i.test(comment.content);

              return (
                <div
                  key={comment.id}
                  className={`flex ${own ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`relative max-w-[75%] rounded-2xl px-3.5 py-2 shadow-sm ${
                      comment.isInternal
                        ? 'bg-amber-500/15 border border-amber-500/30'
                        : own
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'bg-card border border-border rounded-bl-md'
                    } ${comment.isOptimistic ? 'opacity-60' : ''}`}
                  >
                    {/* Sender name (only for others' messages) */}
                    {!own && (
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className={`text-[12px] font-semibold ${
                          isAdmin(comment) ? 'text-rose-500' : comment.author.role === 'STAFF' ? 'text-amber-600 dark:text-amber-400' : 'text-primary'
                        }`}>
                          {comment.author.name}
                        </span>
                        {comment.isInternal && (
                          <Lock className="h-2.5 w-2.5 text-amber-600" />
                        )}
                      </div>
                    )}

                    {/* Own internal note indicator */}
                    {own && comment.isInternal && (
                      <div className="flex items-center gap-1 mb-0.5">
                        <Lock className="h-2.5 w-2.5" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">Internal</span>
                      </div>
                    )}

                    {/* Message content */}
                    {comment.content && (
                      <p className="text-[13px] leading-relaxed whitespace-pre-wrap">
                        {renderMentions(comment.content)}
                      </p>
                    )}

                    {/* Image attachment */}
                    {comment.imageUrl && (
                      <button
                        onClick={() => setLightboxUrl(comment.imageUrl!)}
                        className="mt-1.5 block cursor-pointer"
                      >
                        <img
                          src={comment.imageUrl}
                          alt="Attachment"
                          className="max-h-[180px] max-w-full rounded-lg object-cover hover:opacity-90 transition-opacity"
                        />
                      </button>
                    )}
                    {hasUrl && !comment.imageUrl && (
                      <div className="flex items-center gap-1 text-[11px] opacity-70 mt-1">
                        <Paperclip className="h-3 w-3" />
                        <span>Contains link</span>
                      </div>
                    )}

                    {/* Time + delete row */}
                    <div className={`flex items-center gap-1.5 mt-1 ${own ? 'justify-end' : 'justify-between'}`}>
                      <span className={`text-[10px] ${own ? 'opacity-70' : 'text-muted-foreground'}`}>
                        {formatTime(comment.createdAt)}
                      </span>
                      {canDelete(comment) && (
                        <button
                          onClick={() => deleteMutation.mutate(comment.id)}
                          disabled={deleteMutation.isPending}
                          className="opacity-0 group-hover:opacity-100 hover:!opacity-100 transition-opacity ml-1"
                          title="Delete comment"
                        >
                          <Trash2 className={`h-3 w-3 ${own ? 'opacity-60 hover:opacity-100' : 'text-muted-foreground hover:text-destructive'}`} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="px-4 shrink-0">
          <TypingIndicator names={typingUsers.map((u) => u.userName)} />
        </div>
      )}

      {/* Pending image preview */}
      {pendingImageUrl && (
        <div className="px-4 pt-2 shrink-0">
          <div className="relative inline-block w-fit">
            <img
              src={pendingImageUrl}
              alt="Pending upload"
              className="h-16 w-16 rounded-lg object-cover border border-border"
            />
            <button
              onClick={() => setPendingImageUrl(null)}
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm"
              title="Remove image"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* Input bar */}
      <div className="shrink-0 border-t border-border bg-card px-3 py-2.5">
        {/* Internal note toggle for staff/admin */}
        {(userRole === 'STAFF' || userRole === 'ADMIN') && (
          <div className="mb-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
                className="h-3 w-3 rounded border-input bg-background text-primary"
              />
              <Lock className="h-3 w-3 text-amber-500" />
              Internal Note
            </label>
          </div>
        )}

        <div className="flex items-end gap-2">
          {/* Attachment button */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelect}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || sendMutation.isPending}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors disabled:opacity-40"
            title="Attach image"
          >
            {isUploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Paperclip className="h-5 w-5" />
            )}
          </button>

          {/* Message input */}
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
            placeholder="Message"
            rows={1}
            className="flex-1 resize-none rounded-full border border-input bg-background px-4 py-2.5 text-[13px] outline-none focus:ring-1 focus:ring-ring max-h-[100px] overflow-y-auto"
            style={{ minHeight: '40px' }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = Math.min(target.scrollHeight, 100) + 'px';
            }}
          />

          {/* Send button */}
          <button
            onClick={handleSend}
            disabled={(!input.trim() && !pendingImageUrl) || sendMutation.isPending || isUploading}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:hover:bg-primary"
            title="Send"
          >
            {sendMutation.isPending ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : (
              <Send className="h-4.5 w-4.5" />
            )}
          </button>
        </div>
      </div>

      {sendMutation.isError && (
        <p className="px-4 pb-2 text-[12px] text-destructive shrink-0">
          {(sendMutation.error as Error).message}
        </p>
      )}

      {/* Lightbox overlay */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm cursor-pointer"
          onClick={() => setLightboxUrl(null)}
          onKeyDown={(e) => { if (e.key === 'Escape') setLightboxUrl(null); }}
          role="button"
          tabIndex={0}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full size"
            className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
