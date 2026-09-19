import { Trash2, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CommentItem as CommentItemType, IssueDetailPermissions } from './types';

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
  const isManagerOrAdmin =
    comment.author.role === 'ADMIN' || comment.author.role === 'DEPARTMENT_MANAGER';

  return (
    <div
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
            className="absolute -left-8 top-1/2 -translate-y-1/2 p-1.5 text-destructive opacity-0 transition-opacity hover:bg-destructive/10 rounded-md group-hover:opacity-100 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:opacity-100"
            title="Delete comment"
            aria-label="Delete comment"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
