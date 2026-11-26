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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SystemEvent, CommentItem as CommentItemType, IssueDetailPermissions } from './types';
import { CommentItem } from './CommentItem';
import { CommentForm } from './CommentForm';

export type TimelineItem =
  | { kind: 'comment'; data: CommentItemType }
  | { kind: 'system'; data: SystemEvent };

type ActivityTab = 'all' | 'public' | 'internal';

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
      <div className="flex items-center gap-2 rounded-full border border-border/60 bg-secondary/40 px-3 py-1 text-[11.5px] text-muted-foreground">
        <Icon className="h-3.5 w-3.5 flex-shrink-0" />
        <span className="font-medium">{event.message}</span>
        {event.subtext && <span className="text-[11px] opacity-75">· {event.subtext}</span>}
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
    <div className="flex items-center gap-2 py-1.5 text-[12px] text-muted-foreground">
      <span className="flex gap-0.5">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
      </span>
      <span className="font-medium">{text}</span>
    </div>
  );
}

interface IssueCommentsProps {
  comments: CommentItemType[];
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
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActivityTab>('all');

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

  const mergedTimeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    visibleComments.forEach((c) => {
      if (activeTab === 'public' && c.isInternal) return;
      if (activeTab === 'internal' && !c.isInternal) return;
      items.push({ kind: 'comment', data: c });
    });

    if (activeTab !== 'internal') {
      systemEvents.forEach((e) => items.push({ kind: 'system', data: e }));
    }

    items.sort(
      (a, b) => new Date(a.data.createdAt).getTime() - new Date(b.data.createdAt).getTime()
    );

    return items;
  }, [visibleComments, systemEvents, activeTab]);

  useEffect(() => {
    const container = chatContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [mergedTimeline.length, typingUsers.length, activeTab]);

  const effectiveTab: ActivityTab = permissions.canViewInternalNotes ? activeTab : 'public';

  return (
    <>
      <section className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/15 px-5 py-3">
          <div className="flex items-center gap-2 text-foreground">
            <MessageCircle className="h-4 w-4 text-primary" />
            <h2 className="text-[14px] font-semibold">Activity &amp; Updates</h2>
          </div>

          {permissions.canViewInternalNotes && (
            <div
              className="inline-flex items-center rounded-md border border-border bg-background p-0.5"
              role="tablist"
              aria-label="Activity filter"
            >
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'all'}
                onClick={() => setActiveTab('all')}
                className={cn(
                  'rounded-[5px] px-2.5 py-1 text-[11.5px] font-medium transition-colors',
                  effectiveTab === 'all'
                    ? 'bg-primary text-primary-foreground shadow-xs'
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
                  'inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-[11.5px] font-medium transition-colors',
                  effectiveTab === 'public'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Globe className="h-3 w-3" />
                Public ({publicCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'internal'}
                onClick={() => setActiveTab('internal')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-[11.5px] font-medium transition-colors',
                  effectiveTab === 'internal'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Lock className="h-3 w-3" />
                Internal ({internalCount})
              </button>
            </div>
          )}
        </div>

        {permissions.canViewInternalNotes && effectiveTab === 'internal' && (
          <div className="flex items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-5 py-2 text-[12px] font-medium text-amber-900">
            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            Internal Staff Notes are private to department staff and administrators. Students cannot see them.
          </div>
        )}

        {permissions.canViewInternalNotes && effectiveTab === 'public' && (
          <div className="flex items-center gap-2 border-b border-sky-500/20 bg-sky-500/10 px-5 py-2 text-[12px] font-medium text-sky-900">
            <Globe className="h-3.5 w-3.5 shrink-0 text-sky-700" />
            Showing public updates and timeline events visible to the student reporter.
          </div>
        )}

        <div
          ref={chatContainerRef}
          className="min-h-[260px] max-h-[460px] overflow-y-auto p-4 sm:p-5 space-y-4 bg-black/[0.015]"
        >
          {mergedTimeline.length === 0 ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
              <MessageCircle className="mb-2 h-7 w-7 text-muted-foreground/30" />
              <p className="text-[13px] font-medium text-muted-foreground">
                {effectiveTab === 'internal'
                  ? 'No internal staff notes yet'
                  : effectiveTab === 'public'
                  ? 'No public updates yet'
                  : 'No activity yet'}
              </p>
            </div>
          ) : (
            mergedTimeline.map((item) => {
              if (item.kind === 'system') {
                return <SystemLogEntry key={item.data.id} event={item.data} />;
              }

              const comment = item.data;

              return (
                <CommentItem
                  key={comment.id}
                  comment={comment}
                  permissions={permissions}
                  currentUserId={currentUserId}
                  isDeleting={isDeleting}
                  onDeleteComment={onDeleteComment}
                  setLightboxUrl={setLightboxUrl}
                />
              );
            })
          )}

          <TypingIndicator names={typingUsers.map((u) => u.userName)} />
        </div>

        <CommentForm
          permissions={permissions}
          isSending={isSending}
          defaultInternal={permissions.canViewInternalNotes && effectiveTab === 'internal'}
          onSendComment={onSendComment}
          onUploadImage={onUploadImage}
          onTyping={onTyping}
        />
      </section>

      {lightboxUrl && (
        <div
          role="button"
          tabIndex={0}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setLightboxUrl(null);
            }
          }}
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
