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
    <div className="flex items-center gap-2 px-1 py-1 text-[11.5px] text-muted-foreground">
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="font-medium">{event.message}</span>
      {event.subtext && <span className="opacity-75">· {event.subtext}</span>}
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
    <div className="flex items-center gap-2 py-1 text-[12px] text-muted-foreground">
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="flex items-center gap-2 text-foreground">
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-[14px] font-semibold">Activity</h2>
          </div>

          {permissions.canViewInternalNotes && (
            <div
              className="inline-flex items-center rounded-md border border-border bg-secondary/40 p-0.5"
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
                  'inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-[11.5px] font-medium transition-colors',
                  effectiveTab === 'public'
                    ? 'bg-card text-foreground shadow-xs'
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
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Lock className="h-3 w-3 text-amber-600" />
                Internal ({internalCount})
              </button>
            </div>
          )}
        </div>

        <div
          ref={chatContainerRef}
          className="max-h-[420px] space-y-2.5 overflow-y-auto bg-secondary/15 p-4 sm:p-5"
        >
          {mergedTimeline.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <MessageCircle className="mb-1.5 h-6 w-6 text-muted-foreground/40" />
              <p className="text-[12.5px] font-medium text-muted-foreground">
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
