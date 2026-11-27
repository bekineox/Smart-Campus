import { useEffect, useState, useRef } from 'react';
import { Globe, Loader2, Lock, Paperclip, Send, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  INTERNAL_QUICK_REPLIES,
  PUBLIC_QUICK_REPLIES,
  type QuickReplyTemplate,
} from '@/features/issues/utils/canned-updates';
import type { IssueDetailPermissions } from './types';
import { Button } from '@/components/ui/button';

interface CommentFormProps {
  permissions: Pick<IssueDetailPermissions, 'canComment' | 'canViewInternalNotes'>;
  isSending?: boolean;
  defaultInternal?: boolean;
  onSendComment?: (content: string, imageUrl?: string | null, isInternal?: boolean) => void;
  onUploadImage?: (file: File) => Promise<string>;
  onTyping?: () => void;
}

export function CommentForm({
  permissions,
  isSending = false,
  defaultInternal = false,
  onSendComment,
  onUploadImage,
  onTyping,
}: CommentFormProps) {
  const [input, setInput] = useState('');
  const [isInternal, setIsInternal] = useState(defaultInternal);
  const [editBeforeSend, setEditBeforeSend] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setIsInternal(defaultInternal);
  }, [defaultInternal]);

  const templates = isInternal ? INTERNAL_QUICK_REPLIES : PUBLIC_QUICK_REPLIES;

  const handleQuickReply = (template: QuickReplyTemplate) => {
    if (isUploading || isSending) return;
    if (!editBeforeSend && onSendComment) {
      onSendComment(template.message, null, template.isInternal);
      return;
    }
    setInput(template.message);
    textareaRef.current?.focus();
    onTyping?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !pendingImageUrl) || isSending || isUploading) return;
    onSendComment?.(input.trim(), pendingImageUrl, isInternal);
    setInput('');
    setPendingImageUrl(null);
    setUploadError(null);
    setIsInternal(defaultInternal);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadImage) return;

    try {
      setUploadError(null);
      setIsUploading(true);
      const url = await onUploadImage(file);
      setPendingImageUrl(url);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Failed to upload image');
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

  if (!permissions.canComment) {
    return null;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2.5 border-t border-border bg-card p-3.5"
    >
      {permissions.canViewInternalNotes && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex items-center rounded-md border border-border bg-secondary/40 p-0.5"
            role="group"
            aria-label="Reply visibility"
          >
            <button
              type="button"
              onClick={() => setIsInternal(false)}
              disabled={isUploading || isSending}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[11px] font-medium transition-colors',
                !isInternal
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Globe className="h-3 w-3" />
              Public Reply
            </button>
            <button
              type="button"
              onClick={() => setIsInternal(true)}
              disabled={isUploading || isSending}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[11px] font-medium transition-colors',
                isInternal
                  ? 'bg-card text-amber-700 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Lock className="h-3 w-3" />
              Internal Note
            </button>
          </div>

          <span className="text-[11px] text-muted-foreground">
            {isInternal ? 'Private to staff & admins' : 'Visible to student reporter'}
          </span>
        </div>
      )}

      {permissions.canViewInternalNotes && (
        <div
          className="space-y-1.5 rounded-md border border-border/70 bg-secondary/20 px-2.5 py-2"
          aria-label={isInternal ? 'Internal quick reply templates' : 'Public quick reply templates'}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
              {isInternal ? 'Internal Crew Presets' : 'Public Quick Updates'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={editBeforeSend}
              onClick={() => setEditBeforeSend((prev) => !prev)}
              className="text-[10.5px] font-medium text-primary hover:underline"
            >
              {editBeforeSend ? 'Mode: Insert to edit' : 'Mode: 1-tap send'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                disabled={isUploading || isSending}
                onClick={() => handleQuickReply(tpl)}
                title={tpl.message}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50',
                  isInternal
                    ? 'border-amber-500/30 bg-amber-500/5 text-amber-800 hover:bg-amber-500/15 dark:text-amber-300'
                    : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary'
                )}
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-1.5 text-[12px] font-medium text-destructive"
        >
          {uploadError}
        </div>
      )}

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
            className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground shadow-sm hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2"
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
            ref={textareaRef}
            value={input}
            onChange={handleTyping}
            onKeyDown={handleKeyDown}
            placeholder={
              isInternal
                ? 'Write an internal staff note (hidden from students)...'
                : 'Write a public update or reply...'
            }
            className={cn(
              'min-h-[40px] w-full resize-none rounded-md border bg-background px-3.5 py-2 text-[13px] outline-none transition-colors disabled:opacity-50',
              isInternal
                ? 'border-amber-500/35 focus:border-amber-600 focus:ring-1 focus:ring-amber-600/40'
                : 'border-input focus:border-primary focus:ring-1 focus:ring-primary'
            )}
            rows={2}
            disabled={isUploading || isSending}
            aria-label={isInternal ? 'Write an internal staff note' : 'Write a public update'}
          />
        </div>

        <Button
          type="submit"
          size="sm"
          variant={isInternal ? 'outline' : 'default'}
          disabled={(!input.trim() && !pendingImageUrl) || isUploading || isSending}
          className={cn(
            'h-10 shrink-0 gap-1.5 px-3.5 text-[12px] font-semibold',
            isInternal && 'border-amber-500/35 text-amber-800 hover:bg-amber-500/10'
          )}
          title={isInternal ? 'Post internal note' : 'Send update'}
          aria-label={isInternal ? 'Post internal note' : 'Send update'}
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          {isInternal ? 'Post Note' : 'Send'}
        </Button>
      </div>
    </form>
  );
}
