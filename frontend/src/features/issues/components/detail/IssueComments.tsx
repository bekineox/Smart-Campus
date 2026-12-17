'use client';

import { useMemo, useRef, useState, useEffect } from 'react';
import {
  MessageCircle,
  FileText,
  ArrowRight,
  Building2,
  User,
  MessageSquare,
  CheckCircle2,
  Clock,
  Lock,
  Globe,
  X,
  ArrowDown,
  ExternalLink,
} from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { SystemEvent, CommentItem as CommentItemType, IssueDetailPermissions } from './types';
import type { MentionCandidate } from '@/features/issues/utils/comment-mentions';
import { CommentItem } from './CommentItem';
import { CommentForm } from './CommentForm';
import { InlineErrorAlert } from '@/components/ui/feedback/error-state';
import { Modal, ModalClose, ModalContent } from '@/components/ui/modal';

export type TimelineItem =
  | { kind: 'comment'; data: CommentItemType }
  | { kind: 'system'; data: SystemEvent };

type ActivityTab = 'all' | 'public' | 'internal';

function getDayKey(dateInput: string | Date): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'unknown';
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatDayLabel(dateInput: string | Date): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Activity';

  const now = new Date();
  const todayKey = getDayKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getDayKey(yesterday);
  const key = getDayKey(date);

  if (key === todayKey) return 'Today';
  if (key === yesterdayKey) return 'Yesterday';

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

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
      <div
        className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-3 py-1 text-[12px] text-muted-foreground shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
        title={new Date(event.createdAt).toLocaleString()}
      >
        <Icon className="h-3 w-3 shrink-0 text-primary/80" aria-hidden="true" />
        <span className="font-medium text-foreground/85">{event.message}</span>
        {event.subtext && <span className="text-muted-foreground">· {event.subtext}</span>}
        <span className="text-[12px] opacity-75 tabular-nums">
          · {formatRelativeTime(event.createdAt)}
        </span>
      </div>
    </div>
  );
}

function TypingIndicator({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  const text =
    names.length === 1
      ? `${names[0]} is typing`
      : names.length === 2
      ? `${names[0]} and ${names[1]} are typing`
      : `${names[0]} and ${names.length - 1} others are typing`;
  return (
    <div className="flex items-center gap-2 pt-1">
      <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-border bg-card px-3 py-1.5 text-[12px] text-muted-foreground shadow-xs">
        <span className="flex items-center gap-0.5" aria-hidden="true">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.2s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.1s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70" />
        </span>
        <span className="font-medium">{text}...</span>
      </div>
    </div>
  );
}

interface IssueCommentsProps {
  comments: CommentItemType[];
  systemEvents: SystemEvent[];
  permissions: Pick<
    IssueDetailPermissions,
    'canComment' | 'canViewInternalNotes' | 'canDeleteAnyComment'
  >;
  currentUserId?: string;
  typingUsers?: { userId: string; userName: string }[];
  mentionCandidates?: MentionCandidate[];
  commentError?: string | null;
  onClearCommentError?: () => void;
  isSending?: boolean;
  isEditing?: boolean;
  isDeleting?: boolean;
  onSendComment?: (
    content: string,
    imageUrl?: string | null,
    isInternal?: boolean
  ) => void | Promise<unknown>;
  onEditComment?: (commentId: string, content: string, imageUrl?: string | null) => void;
  onDeleteComment?: (commentId: string) => void;
  onUploadImage?: (file: File) => Promise<string>;
  onRemoveUploadedImage?: (imageUrl: string) => void | Promise<void>;
  onTyping?: (options?: { isInternal?: boolean; isTyping?: boolean }) => void;
}

export function IssueComments({
  comments,
  systemEvents,
  permissions,
  currentUserId,
  typingUsers = [],
  mentionCandidates = [],
  commentError = null,
  onClearCommentError,
  isSending = false,
  isEditing = false,
  isDeleting = false,
  onSendComment,
  onEditComment,
  onDeleteComment,
  onUploadImage,
  onRemoveUploadedImage,
  onTyping,
}: IssueCommentsProps) {
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActivityTab>('all');
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const visibleComments = useMemo(
    () =>
      permissions.canViewInternalNotes
        ? comments
        : comments.filter((comment) => !comment.isInternal),
    [comments, permissions.canViewInternalNotes]
  );

  const publicCount = useMemo(
    () => visibleComments.filter((comment) => !comment.isInternal).length,
    [visibleComments]
  );
  const internalCount = useMemo(
    () => visibleComments.filter((comment) => Boolean(comment.isInternal)).length,
    [visibleComments]
  );

  const effectiveTab: ActivityTab = permissions.canViewInternalNotes ? activeTab : 'all';

  const mergedTimeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    visibleComments.forEach((c) => {
      if (effectiveTab === 'public' && c.isInternal) return;
      if (effectiveTab === 'internal' && !c.isInternal) return;
      items.push({ kind: 'comment', data: c });
    });

    if (effectiveTab !== 'internal') {
      systemEvents.forEach((e) => items.push({ kind: 'system', data: e }));
    }

    items.sort(
      (a, b) => new Date(a.data.createdAt).getTime() - new Date(b.data.createdAt).getTime()
    );

    return items;
  }, [visibleComments, systemEvents, effectiveTab]);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    const container = chatContainerRef.current;
    if (!container) return;
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ top: container.scrollHeight, behavior });
    } else {
      container.scrollTop = container.scrollHeight;
    }
  };

  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceFromBottom < 140 || mergedTimeline.length <= 4) {
      container.scrollTop = container.scrollHeight;
    }
  }, [mergedTimeline.length, typingUsers.length, effectiveTab]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxUrl(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [lightboxUrl]);

  const handleScroll = () => {
    const container = chatContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollBottom(distanceFromBottom > 120);
  };

  return (
    <>
      <section
        aria-label="Issue activity and discussion"
        className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-[inset_0_1px_0_var(--specular-edge)]"
      >
        {/* Header & Conversation Scope Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted/40 text-primary">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[14px] font-semibold text-foreground">
                  Activity &amp; Discussion
                </h2>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[12px] font-semibold tabular-nums text-muted-foreground">
                  {mergedTimeline.length}
                </span>
              </div>
              <p className="text-[12px] text-muted-foreground">
                {permissions.canViewInternalNotes
                  ? 'Coordinate updates with reporters and internal maintenance crew'
                  : 'Real-time updates and direct thread with campus operations'}
              </p>
            </div>
          </div>

          {permissions.canViewInternalNotes && (
            <div
              className="inline-flex items-center rounded-lg border border-border bg-secondary/50 p-0.5"
              role="tablist"
              aria-label="Activity filter"
            >
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'all'}
                onClick={() => setActiveTab('all')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[12px] font-medium transition-all',
                  effectiveTab === 'all'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                All ({visibleComments.length + systemEvents.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'public'}
                onClick={() => setActiveTab('public')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium transition-all',
                  effectiveTab === 'public'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Globe className="h-3 w-3 text-primary" aria-hidden="true" />
                Public ({publicCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'internal'}
                onClick={() => setActiveTab('internal')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium transition-all',
                  effectiveTab === 'internal'
                    ? 'bg-card text-amber-700 shadow-xs dark:text-amber-300'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Lock className="h-3 w-3 text-amber-600" aria-hidden="true" />
                Internal ({internalCount})
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Thread Container */}
        <div className="relative">
          <div
            ref={chatContainerRef}
            onScroll={handleScroll}
            className="max-h-[460px] min-h-[180px] space-y-3 overflow-y-auto bg-secondary/20 px-4 py-4 sm:px-5"
          >
            {mergedTimeline.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-[13px] font-semibold text-foreground">
                  {effectiveTab === 'internal'
                    ? 'No internal crew notes yet'
                    : effectiveTab === 'public'
                    ? 'No public updates yet'
                    : 'Start the conversation'}
                </p>
                <p className="mt-1 max-w-xs text-[12px] text-muted-foreground">
                  {effectiveTab === 'internal'
                    ? 'Leave private handoff notes or diagnostics visible only to staff and admins.'
                    : 'Updates, status milestones, and replies will appear here in chronological order.'}
                </p>
              </div>
            ) : (
              mergedTimeline.map((item, idx) => {
                const currentDay = getDayKey(item.data.createdAt);
                const prevDay =
                  idx > 0 ? getDayKey(mergedTimeline[idx - 1].data.createdAt) : null;
                const showDateDivider = idx === 0 || currentDay !== prevDay;

                return (
                  <div
                    key={
                      item.kind === 'system'
                        ? `sys-${item.data.id}`
                        : `msg-${item.data.id}`
                    }
                    className="space-y-3"
                  >
                    {showDateDivider && (
                      <div className="flex items-center gap-3 py-1" role="separator">
                        <div className="h-px flex-1 bg-border/70" />
                        <span className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {formatDayLabel(item.data.createdAt)}
                        </span>
                        <div className="h-px flex-1 bg-border/70" />
                      </div>
                    )}

                    {item.kind === 'system' ? (
                      <SystemLogEntry event={item.data} />
                    ) : (
                      <CommentItem
                        comment={item.data}
                        permissions={permissions}
                        currentUserId={currentUserId}
                        isDeleting={isDeleting}
                        isEditing={isEditing}
                        onEditComment={onEditComment}
                        onDeleteComment={onDeleteComment}
                        setLightboxUrl={setLightboxUrl}
                      />
                    )}
                  </div>
                );
              })
            )}

            <TypingIndicator names={typingUsers.map((u) => u.userName)} />
          </div>

          {showScrollBottom && (
            <button
              type="button"
              onClick={() => scrollToBottom('smooth')}
              className="absolute bottom-3 right-4 inline-flex items-center gap-1 rounded-full border border-border bg-card/95 px-3 py-1.5 text-[12px] font-semibold text-foreground shadow-md backdrop-blur-xs transition-transform hover:scale-105 hover:border-primary/40 hover:text-primary"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              Latest
            </button>
          )}
        </div>

        {/* Sticky Composer */}
        {!permissions.canComment && commentError && (
          <div className="border-t border-border bg-card px-3.5 py-2.5">
            <InlineErrorAlert message={commentError} onDismiss={onClearCommentError} />
          </div>
        )}
        <CommentForm
          permissions={permissions}
          isSending={isSending}
          defaultInternal={permissions.canViewInternalNotes && effectiveTab === 'internal'}
          mentionCandidates={mentionCandidates}
          commentError={commentError}
          onClearCommentError={onClearCommentError}
          onSendComment={onSendComment}
          onUploadImage={onUploadImage}
          onRemoveUploadedImage={onRemoveUploadedImage}
          onTyping={onTyping}
        />
      </section>

      {/* Polished Attachment Lightbox */}
      <Modal
        open={Boolean(lightboxUrl)}
        onOpenChange={(open) => {
          if (!open) setLightboxUrl(null);
        }}
      >
        <ModalContent
          variant="lightbox"
          aria-label="Image attachment preview"
          backdropClassName="bg-black/80 backdrop-blur-xs"
          onClick={() => setLightboxUrl(null)}
        >
          {lightboxUrl && (
            <div
              className="relative max-h-[90vh] max-w-[92vw]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute -top-11 right-0 flex items-center gap-2">
                <a
                  href={lightboxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/15 px-3 text-[12px] font-medium text-white backdrop-blur-xs hover:bg-white/25"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open original
                </a>
                <ModalClose
                  aria-label="Close attachment preview"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white backdrop-blur-xs hover:bg-white/25 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </ModalClose>
              </div>
              <img
                src={lightboxUrl}
                alt="Fullscreen attachment"
                className="max-h-[85vh] max-w-[90vw] rounded-lg border border-white/15 bg-black/40 object-contain shadow-2xl"
              />
            </div>
          )}
        </ModalContent>
      </Modal>
    </>
  );
}
