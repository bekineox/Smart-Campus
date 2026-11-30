'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { parseDiagnosticWorkLog } from '@/features/issues/utils/canned-updates';
import type { CommentItem as CommentItemType, IssueDetailPermissions } from './types';

function renderMentions(text: string) {
  const parts = text.split(/(@[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('@') && part.length > 1) {
      return (
        <span
          key={i}
          className="inline-flex items-center rounded bg-primary/15 px-1.5 py-0.5 text-[12.5px] font-semibold text-primary"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

function getRoleMeta(role?: string) {
  switch (role) {
    case 'ADMIN':
      return {
        label: 'Admin',
        badgeClass:
          'border-[#0F6B5B]/25 bg-[#0F6B5B]/10 text-[#0F6B5B] dark:text-[#7FE0C7]',
        avatarClass: 'bg-[#0F6B5B] text-white',
      };
    case 'STAFF':
    case 'DEPARTMENT_MANAGER':
      return {
        label: 'Staff',
        badgeClass:
          'border-teal-600/25 bg-teal-500/10 text-teal-800 dark:text-teal-300',
        avatarClass: 'bg-[#163832] text-[#DAF1DE]',
      };
    default:
      return {
        label: 'Reporter',
        badgeClass: 'border-border bg-secondary text-muted-foreground',
        avatarClass: 'bg-secondary text-foreground',
      };
  }
}

interface CommentItemProps {
  comment: CommentItemType;
  permissions: Pick<IssueDetailPermissions, 'canComment' | 'canViewInternalNotes'>;
  currentUserId?: string;
  isDeleting?: boolean;
  onDeleteComment?: (commentId: string) => void;
  setLightboxUrl: (url: string) => void;
}

export function CommentItem({
  comment,
  permissions,
  currentUserId,
  isDeleting,
  onDeleteComment,
  setLightboxUrl,
}: CommentItemProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (comment.isInternal && !permissions.canViewInternalNotes) return null;

  const isOwn = Boolean(currentUserId && currentUserId === comment.authorId);
  const roleMeta = getRoleMeta(comment.author.role);
  const exactTime = new Date(comment.createdAt).toLocaleString();
  const initials = (comment.author.name?.trim() || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <div
      className={cn(
        'flex w-full gap-2.5',
        isOwn ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      {/* Avatar */}
      <div
        aria-hidden="true"
        className={cn(
          'mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold shadow-xs',
          roleMeta.avatarClass
        )}
      >
        {initials || 'U'}
      </div>

      {/* Bubble */}
      <article
        className={cn(
          'group relative max-w-[85%] rounded-2xl border px-3.5 py-2.5 text-[13px] transition-colors sm:max-w-[78%]',
          isOwn
            ? 'rounded-tr-sm'
            : 'rounded-tl-sm',
          comment.isInternal
            ? 'border-amber-500/35 bg-amber-500/[0.06] dark:bg-amber-500/[0.09]'
            : isOwn
              ? 'border-[var(--surface-mint-border)]/70 bg-[var(--surface-mint)]/55 dark:border-emerald-500/30 dark:bg-emerald-500/12'
              : 'border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]',
          comment.isOptimistic && 'opacity-70'
        )}
      >
        <div
          className={cn(
            'mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1',
            isOwn && 'flex-row-reverse'
          )}
        >
          <div className="flex min-w-0 items-center gap-1.5 text-[11.5px]">
            <span className="truncate font-semibold text-foreground">
              {isOwn ? 'You' : comment.author.name}
            </span>
            <span
              className={cn(
                'rounded-full border px-1.5 py-0.2 text-[10px] font-semibold',
                roleMeta.badgeClass
              )}
            >
              {roleMeta.label}
            </span>
            {comment.isInternal && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                Internal
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <time
              dateTime={comment.createdAt}
              title={exactTime}
              className="inline-flex items-center gap-1 text-[10.5px] tabular-nums text-muted-foreground"
            >
              {comment.isOptimistic ? (
                <>
                  <Clock className="h-2.5 w-2.5 animate-pulse" aria-hidden="true" />
                  Sending...
                </>
              ) : (
                formatRelativeTime(comment.createdAt)
              )}
            </time>

            {isOwn && permissions.canComment && !comment.isOptimistic && (
              confirmingDelete ? (
                <div className="inline-flex items-center gap-1 rounded-md border border-destructive/30 bg-card px-1.5 py-0.5 text-[10.5px]">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => {
                      setConfirmingDelete(false);
                      onDeleteComment?.(comment.id);
                    }}
                    className="font-semibold text-destructive hover:underline"
                  >
                    Remove
                  </button>
                  <span className="text-muted-foreground">/</span>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="font-medium text-muted-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={isDeleting}
                  className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 disabled:opacity-50 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title="Delete comment"
                  aria-label="Delete comment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )
            )}
          </div>
        </div>

        {comment.imageUrl && (
          <button
            type="button"
            onClick={() => setLightboxUrl(comment.imageUrl!)}
            aria-label="View attached image full size"
            className="group/img relative mb-2 block overflow-hidden rounded-lg border border-border bg-secondary/20"
          >
            <img
              src={comment.imageUrl}
              alt="Comment attachment"
              className="max-h-56 w-full object-cover transition-transform duration-200 group-hover/img:scale-[1.02]"
            />
            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover/img:opacity-100">
              <ZoomIn className="h-3 w-3" aria-hidden="true" />
              Expand
            </span>
          </button>
        )}

        {comment.content && (() => {
          const diagnostic = parseDiagnosticWorkLog(comment.content);
          if (diagnostic) {
            return (
              <div className="mt-1 space-y-1.5 rounded-lg border border-emerald-600/25 bg-card/85 p-3 text-[12.5px] shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary dark:text-[#7FE0C7]">
                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Completion Diagnostic Log
                  </span>
                  {diagnostic.safetyTested && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-mint)] px-2 py-0.5 text-[10.5px] font-semibold text-[#0F3D36] dark:bg-emerald-500/15 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Safety Tested
                    </span>
                  )}
                </div>
                {diagnostic.rootCause && (
                  <p className="text-foreground/90">
                    <strong className="font-semibold text-foreground">Root Cause:</strong>{' '}
                    {diagnostic.rootCause}
                  </p>
                )}
                {diagnostic.actionTaken && (
                  <p className="text-foreground/90">
                    <strong className="font-semibold text-foreground">Action Taken:</strong>{' '}
                    {diagnostic.actionTaken}
                  </p>
                )}
                {diagnostic.partsUsed && (
                  <p className="text-foreground/90">
                    <strong className="font-semibold text-foreground">Parts Used:</strong>{' '}
                    {diagnostic.partsUsed}
                  </p>
                )}
              </div>
            );
          }

          return (
            <p className="whitespace-pre-wrap break-words leading-relaxed text-foreground">
              {renderMentions(comment.content)}
            </p>
          );
        })()}
      </article>
    </div>
  );
}
