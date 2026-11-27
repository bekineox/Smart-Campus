import { Lock, Trash2 } from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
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

      {comment.content && (
        <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">
          {renderMentions(comment.content)}
        </p>
      )}
    </article>
  );
}
