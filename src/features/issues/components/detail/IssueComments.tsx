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
} from 'lucide-react';
import type { SystemEvent, CommentItem as CommentItemType, IssueDetailPermissions } from './types';
import { CommentItem } from './CommentItem';
import { CommentForm } from './CommentForm';

export type TimelineItem =
  | { kind: 'comment'; data: CommentItemType }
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
