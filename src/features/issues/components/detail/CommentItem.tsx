import { CheckCircle2, ClipboardCheck, Lock, Trash2 } from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import { parseDiagnosticWorkLog } from '@/features/issues/utils/canned-updates';
import type { CommentItem as CommentItemType, IssueDetailPermissions } from './types';

function renderMentions(text: string) {
  const parts = text.split(/(@\w+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('@')) {
      return (
        <span
          key={i}
          className="inline-flex items-center rounded bg-primary/10 px-1 py-0.5 text-[13px] font-medium text-primary"
        >
          {part}
        </span>
      );
    }
    return part;
  });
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
  if (comment.isInternal && !permissions.canViewInternalNotes) return null;

  const isOwn = currentUserId === comment.authorId;
  const isStaffOrAdmin =
    comment.author.role === 'ADMIN' ||
    comment.author.role === 'STAFF' ||
    comment.author.role === 'DEPARTMENT_MANAGER';

  return (
    <article
      className={cn(
        'group relative rounded-md border border-border bg-card px-4 py-3 text-[13px] transition-colors',
        comment.isInternal && 'border-l-2 border-l-amber-500 bg-amber-500/[0.03]',
        comment.isOptimistic && 'opacity-70'
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-[12px]">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-foreground">
            {comment.author.name.charAt(0).toUpperCase()}
          </span>
          <span className="truncate font-semibold text-foreground">{comment.author.name}</span>
          {isStaffOrAdmin && (
            <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              Staff
            </span>
          )}
          {comment.isInternal && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
              <Lock className="h-2.5 w-2.5" />
              Internal
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatRelativeTime(comment.createdAt)}
          </span>
          {isOwn && permissions.canComment && !comment.isOptimistic && (
            <button
              type="button"
              onClick={() => onDeleteComment?.(comment.id)}
              disabled={isDeleting}
              className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 disabled:opacity-50 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Delete comment"
              aria-label="Delete comment"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {comment.imageUrl && (
        <div className="mb-2 overflow-hidden rounded border border-border bg-secondary/20">
          <img
            src={comment.imageUrl}
            alt="Comment attachment"
            className="max-h-52 w-full cursor-zoom-in object-contain"
            onClick={() => setLightboxUrl(comment.imageUrl!)}
          />
        </div>
      )}

      {comment.content && (() => {
        const diagnostic = parseDiagnosticWorkLog(comment.content);
        if (diagnostic) {
          return (
            <div className="mt-1 space-y-1.5 rounded-md border border-emerald-500/25 bg-emerald-500/[0.05] p-3 text-[12.5px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Completion Diagnostic Log
                </span>
                {diagnostic.safetyTested && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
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
          <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">
            {renderMentions(comment.content)}
          </p>
        );
      })()}
    </article>
  );
}
