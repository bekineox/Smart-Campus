'use client';

import { useMemo, useRef, useState, useEffect } from 'react';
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
import type { SystemEvent, CommentItem, IssueDetailPermissions } from './types';
import { Button } from '@/components/ui/button';

export type TimelineItem =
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
        {event.subtext && <span className="text-[11px] opacity-70">· {event.subtext}</span>}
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

interface IssueCommentsProps {
  comments: CommentItem[];
  systemEvents: SystemEvent[];
  permissions: Pick<IssueDetailPermissions, 'canComment' | 'canViewInternalNotes'>;
  currentUserId?: string;
  typingUsers?: { userId: string; userName: string }[];
  isSending?: boolean;
  isDeleting?: boolean;
  onSendComment?: (content: string, imageUrl?: string | null, isInternal?: boolean) => void;
  onDeleteComment?: (commentId: string) => void;
  onUploadImage?: (file: File) => Promise<string>;
  onTyping?: () => void;
}

export function IssueComments({
  comments,
  systemEvents,
  permissions,
  currentUserId,
  typingUsers = [],
  isSending = false,
  isDeleting = false,
  onSendComment,
  onDeleteComment,
  onUploadImage,
  onTyping,
}: IssueCommentsProps) {
  const [input, setInput] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const mergedTimeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];
    comments.forEach((c) => items.push({ kind: 'comment', data: c }));
    systemEvents.forEach((e) => items.push({ kind: 'system', data: e }));

    items.sort(
      (a, b) => new Date(a.data.createdAt).getTime() - new Date(b.data.createdAt).getTime()
    );

    return items;
  }, [comments, systemEvents]);

  useEffect(() => {
    const container = chatContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [mergedTimeline.length, typingUsers.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !pendingImageUrl) || isSending || isUploading) return;
    onSendComment?.(input.trim(), pendingImageUrl, isInternal);
    setInput('');
    setPendingImageUrl(null);
    setIsInternal(false);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadImage) return;

    try {
      setIsUploading(true);
      const url = await onUploadImage(file);
      setPendingImageUrl(url);
    } catch (error) {
      console.error('Failed to upload image:', error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    onTyping?.();
  };

  return (
    <>
      <section className="flex h-[600px] flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-secondary/10">
          <div className="flex items-center gap-2 text-foreground">
            <MessageCircle className="h-4 w-4" />
            <h2 className="text-[14px] font-semibold">Activity & Discussion</h2>
          </div>
        </div>

        <div
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto p-4 space-y-4 bg-black/[0.02]"
        >
          {mergedTimeline.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageCircle className="mb-2 h-8 w-8 text-muted-foreground/30" />
              <p className="text-[13px] font-medium text-muted-foreground">No activity yet</p>
            </div>
          ) : (
            mergedTimeline.map((item) => {
              if (item.kind === 'system') {
                return <SystemLogEntry key={item.data.id} event={item.data} />;
              }

              const comment = item.data;
              if (comment.isInternal && !permissions.canViewInternalNotes) return null;

              const isOwn = currentUserId === comment.authorId;
              const isManagerOrAdmin =
                comment.author.role === 'ADMIN' || comment.author.role === 'DEPARTMENT_MANAGER';

              return (
                <div
                  key={comment.id}
                  className={cn(
                    'flex w-full flex-col gap-1',
                    isOwn ? 'items-end' : 'items-start',
                    comment.isOptimistic && 'opacity-70'
                  )}
                >
                  <div
                    className={cn(
                      'flex items-center gap-2 text-[11px] font-medium',
                      isOwn ? 'flex-row-reverse' : 'flex-row'
                    )}
                  >
                    <span className="text-foreground">{comment.author.name}</span>
                    {isManagerOrAdmin && (
                      <span className="rounded bg-blue-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-blue-600">
                        Staff
                      </span>
                    )}
                    <span className="text-muted-foreground">
                      {new Date(comment.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {comment.isInternal && (
                      <span className="flex items-center gap-1 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-600">
                        <Lock className="h-3 w-3" />
                        Internal
                      </span>
                    )}
                  </div>

                  <div
                    className={cn(
                      'group relative max-w-[85%] rounded-2xl px-4 py-2.5 text-[13px] shadow-sm',
                      isOwn
                        ? comment.isInternal
                          ? 'rounded-tr-sm bg-amber-600 text-white'
                          : 'rounded-tr-sm bg-primary text-primary-foreground'
                        : comment.isInternal
                        ? 'rounded-tl-sm border border-amber-500/20 bg-amber-500/10 text-amber-900'
                        : 'rounded-tl-sm border border-border bg-card text-foreground'
                    )}
                  >
                    {comment.imageUrl && (
                      <div className="mb-2 overflow-hidden rounded-lg bg-black/10 -mx-1">
                        <img
                          src={comment.imageUrl}
                          alt="Comment attachment"
                          className="max-h-48 cursor-zoom-in object-contain w-full"
                          onClick={() => setLightboxUrl(comment.imageUrl!)}
                        />
                      </div>
                    )}
                    <p className="whitespace-pre-wrap leading-relaxed">
                      {renderMentions(comment.content)}
                    </p>

                    {isOwn && permissions.canComment && !comment.isOptimistic && (
                      <button
                        onClick={() => onDeleteComment?.(comment.id)}
                        disabled={isDeleting}
                        className="absolute -left-8 top-1/2 -translate-y-1/2 p-1.5 text-destructive opacity-0 transition-opacity hover:bg-destructive/10 rounded-md group-hover:opacity-100 disabled:opacity-50"
                        title="Delete comment"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}

          <TypingIndicator names={typingUsers.map((u) => u.userName)} />
        </div>

        {permissions.canComment && (
          <form
            onSubmit={handleSubmit}
            className="border-t border-border bg-card p-3 flex flex-col gap-2"
          >
            {pendingImageUrl && (
              <div className="relative inline-block w-max rounded-lg border border-border bg-secondary p-1">
                <img
                  src={pendingImageUrl}
                  alt="Attachment preview"
                  className="h-16 w-16 rounded object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPendingImageUrl(null)}
                  className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground shadow-sm hover:bg-destructive/90"
                  title="Remove attachment"
                  aria-label="Remove attachment"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
                disabled={isUploading || isSending}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground hover:bg-secondary"
                disabled={isUploading || isSending}
                onClick={() => fileInputRef.current?.click()}
                title="Attach photo"
                aria-label="Attach photo"
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Paperclip className="h-4 w-4" />
                )}
              </Button>

              <div className="relative flex-1">
                <textarea
                  value={input}
                  onChange={handleTyping}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message..."
                  className="min-h-[40px] w-full resize-none rounded-xl border border-input bg-background px-4 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50"
                  rows={1}
                  disabled={isUploading || isSending}
                  aria-label="Type a message"
                />
              </div>

              <Button
                type="submit"
                size="icon"
                disabled={(!input.trim() && !pendingImageUrl) || isUploading || isSending}
                className="shrink-0 rounded-xl"
                title="Send message"
                aria-label="Send message"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>

            {permissions.canViewInternalNotes && (
              <div className="flex items-center px-10">
                <label className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                    disabled={isUploading || isSending}
                    className="rounded border-input text-amber-600 focus:ring-amber-600 focus:ring-offset-background cursor-pointer h-3.5 w-3.5"
                  />
                  Mark as internal note (hidden from student)
                </label>
              </div>
            )}
          </form>
        )}
      </section>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <img
            src={lightboxUrl}
            alt="Fullscreen attachment"
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
        </div>
      )}
    </>
  );
}
