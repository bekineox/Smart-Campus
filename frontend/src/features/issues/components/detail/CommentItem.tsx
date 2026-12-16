'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  Pencil,
  Trash2,
  X,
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
          'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] text-[var(--accent-signal-foreground)]',
        avatarClass: 'bg-[#09090B] text-white',
      };
    case 'STAFF':
    case 'DEPARTMENT_MANAGER':
      return {
        label: 'Staff',
        badgeClass:
          'border-teal-600/25 bg-teal-500/10 text-teal-800 dark:text-teal-300',
        avatarClass: 'bg-zinc-800 text-zinc-100',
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
  permissions: Pick<
    IssueDetailPermissions,
    'canComment' | 'canViewInternalNotes' | 'canDeleteAnyComment'
  >;
  currentUserId?: string;
  isDeleting?: boolean;
  isEditing?: boolean;
  onEditComment?: (commentId: string, content: string, imageUrl?: string | null) => void;
  onDeleteComment?: (commentId: string) => void;
  setLightboxUrl: (url: string) => void;
}

export function CommentItem({
  comment,
  permissions,
  currentUserId,
  isDeleting,
  isEditing = false,
  onEditComment,
  onDeleteComment,
  setLightboxUrl,
}: CommentItemProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftContent, setDraftContent] = useState(comment.content);
  const [draftImageUrl, setDraftImageUrl] = useState<string | null | undefined>(comment.imageUrl);

  if (comment.isInternal && !permissions.canViewInternalNotes) return null;

  const isOwn = Boolean(currentUserId && currentUserId === comment.authorId);
  const isDiagnostic = Boolean(comment.content && parseDiagnosticWorkLog(comment.content));
  const wasEdited =
    Boolean(comment.updatedAt) &&
    new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime() > 1_000;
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
              ? 'border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] dark:border-emerald-500/30 dark:bg-emerald-500/12'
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
              {wasEdited && !comment.isOptimistic && (
                <span className="text-[10px] italic text-muted-foreground/80">(edited)</span>
              )}
            </time>

            {((isOwn && permissions.canComment) || permissions.canDeleteAnyComment) &&
              !comment.isOptimistic && (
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
              ) : !editing ? (
                <div className="inline-flex items-center gap-0.5">
                  {isOwn && permissions.canComment && onEditComment && !isDiagnostic && (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmingDelete(false);
                        setDraftContent(comment.content);
                        setDraftImageUrl(comment.imageUrl ?? null);
                        setEditing(true);
                      }}
                      disabled={isDeleting || isEditing}
                      className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-secondary hover:text-foreground group-hover:opacity-100 disabled:opacity-50 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title="Edit comment"
                      aria-label="Edit comment"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    disabled={isDeleting || isEditing}
                    className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 disabled:opacity-50 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    title={isOwn ? 'Delete comment' : 'Remove comment (Admin moderation)'}
                    aria-label={isOwn ? 'Delete comment' : 'Moderate delete comment'}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null
            )}
          </div>
        </div>

        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const nextContent = draftContent.trim();
              const nextImage = draftImageUrl ?? null;
              if (!nextContent && !nextImage) return;
              onEditComment?.(
                comment.id,
                nextContent,
                nextImage !== (comment.imageUrl ?? null) ? nextImage : undefined
              );
              setEditing(false);
            }}
            className="space-y-2 pt-1"
          >
            {draftImageUrl && (
              <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background/80 px-2.5 py-1.5 text-[11px]">
                <span className="truncate text-muted-foreground">Attached photo</span>
                <button
                  type="button"
                  onClick={() => setDraftImageUrl(null)}
                  className="inline-flex items-center gap-0.5 font-semibold text-destructive hover:underline"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Remove photo
                </button>
              </div>
            )}
            <textarea
              aria-label="Edit comment text"
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setEditing(false);
                }
              }}
              rows={2}
              maxLength={2000}
              className="w-full resize-none rounded-lg border border-input bg-background px-2.5 py-1.5 text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-md px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isEditing || (!draftContent.trim() && !draftImageUrl)}
                className="rounded-md bg-primary px-2.5 py-1 text-[11.5px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {isEditing ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        ) : (
          <>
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
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary dark:text-sky-300">
                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Completion Diagnostic Log
                  </span>
                  {diagnostic.safetyTested && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted/40 px-2 py-0.5 text-[10.5px] font-semibold text-foreground dark:bg-emerald-500/15 dark:text-emerald-300">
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
          </>
        )}
      </article>
    </div>
  );
}
