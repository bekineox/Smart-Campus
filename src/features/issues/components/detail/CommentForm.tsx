'use client';

import { useEffect, useState, useRef } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Globe,
  Loader2,
  Lock,
  Paperclip,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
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
  const [showTemplates, setShowTemplates] = useState(true);
  const [editBeforeSend, setEditBeforeSend] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setIsInternal(defaultInternal);
  }, [defaultInternal]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  const templates = isInternal ? INTERNAL_QUICK_REPLIES : PUBLIC_QUICK_REPLIES;

  const uploadSingleImage = async (file: File) => {
    if (!onUploadImage) return;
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
    if (!file) return;
    await uploadSingleImage(file);
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const imageItem = Array.from(e.clipboardData?.items ?? []).find((item) =>
      item.type.startsWith('image/')
    );
    const file = imageItem?.getAsFile();
    if (file && onUploadImage) {
      e.preventDefault();
      await uploadSingleImage(file);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      await uploadSingleImage(file);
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
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDrop}
      className={cn(
        'flex flex-col gap-2.5 border-t border-border bg-card p-3.5 transition-colors',
        isDraggingFile && 'bg-[var(--surface-mint)]/35'
      )}
    >
      {permissions.canViewInternalNotes && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center rounded-lg border border-border bg-secondary/50 p-0.5"
              role="group"
              aria-label="Reply visibility"
            >
              <button
                type="button"
                onClick={() => setIsInternal(false)}
                disabled={isUploading || isSending}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-all',
                  !isInternal
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Globe className="h-3 w-3 text-primary" aria-hidden="true" />
                Public Reply
              </button>
              <button
                type="button"
                onClick={() => setIsInternal(true)}
                disabled={isUploading || isSending}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-all',
                  isInternal
                    ? 'bg-card text-amber-700 shadow-xs dark:text-amber-300'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Lock className="h-3 w-3 text-amber-600" aria-hidden="true" />
                Internal Note
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowTemplates((prev) => !prev)}
              aria-expanded={showTemplates}
              className={cn(
                'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
                showTemplates
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-secondary/40 text-muted-foreground hover:text-foreground'
              )}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Quick Replies
              {showTemplates ? (
                <ChevronUp className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          </div>

          <span
            className={cn(
              'text-[11px] font-medium',
              isInternal ? 'text-amber-700 dark:text-amber-300' : 'text-muted-foreground'
            )}
          >
            {isInternal ? 'Private to staff & admins' : 'Visible to student reporter'}
          </span>
        </div>
      )}

      {permissions.canViewInternalNotes && showTemplates && (
        <div
          className="space-y-2 rounded-lg border border-border/80 bg-secondary/25 px-3 py-2.5"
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
          className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-1.5 text-[12px] font-medium text-destructive"
        >
          {uploadError}
        </div>
      )}

      {/* Unified Input Shell */}
      <div
        className={cn(
          'rounded-xl border bg-background p-2 transition-shadow focus-within:ring-2',
          isInternal
            ? 'border-amber-500/40 bg-amber-500/[0.02] focus-within:border-amber-600 focus-within:ring-amber-500/20'
            : 'border-input focus-within:border-primary focus-within:ring-primary/20'
        )}
      >
        {pendingImageUrl && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-border bg-secondary/40 p-1.5 w-fit">
            <img
              src={pendingImageUrl}
              alt="Attachment preview"
              className="h-12 w-12 rounded-md object-cover"
            />
            <div className="pr-1">
              <p className="text-[11px] font-medium text-foreground">Photo ready</p>
              <button
                type="button"
                onClick={() => setPendingImageUrl(null)}
                className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-destructive hover:underline"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={input}
          onChange={handleTyping}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={
            isInternal
              ? 'Write an internal staff note (hidden from students)...'
              : 'Write an update, question, or @mention...'
          }
          className="max-h-[140px] min-h-[40px] w-full resize-none bg-transparent px-2 py-1 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-50"
          rows={1}
          disabled={isUploading || isSending}
          aria-label={isInternal ? 'Write an internal staff note' : 'Write a public update'}
        />

        <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-border/60 pt-1.5">
          <div className="flex items-center gap-2">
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
              size="sm"
              className="h-7 gap-1.5 px-2 text-[11.5px] text-muted-foreground hover:bg-secondary hover:text-foreground"
              disabled={isUploading || isSending}
              onClick={() => fileInputRef.current?.click()}
              title="Attach photo (or paste / drag-and-drop)"
              aria-label="Attach photo"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Paperclip className="h-3.5 w-3.5" />
              )}
              <span>{isUploading ? 'Uploading...' : 'Attach Photo'}</span>
            </Button>
            <span className="hidden text-[10.5px] text-muted-foreground sm:inline">
              Enter to send · Shift+Enter new line
            </span>
          </div>

          <Button
            type="submit"
            size="sm"
            variant={isInternal ? 'outline' : 'default'}
            disabled={(!input.trim() && !pendingImageUrl) || isUploading || isSending}
            className={cn(
              'h-8 shrink-0 gap-1.5 rounded-lg px-3.5 text-[12px] font-semibold',
              isInternal &&
                'border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
            )}
            title={isInternal ? 'Post internal note' : 'Send update'}
            aria-label={isInternal ? 'Post internal note' : 'Send update'}
          >
            {isSending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {isInternal ? 'Post Note' : 'Send'}
          </Button>
        </div>
      </div>
    </form>
  );
}
