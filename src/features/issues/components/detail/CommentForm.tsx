import { useState, useRef } from 'react';
import { Loader2, Send, Paperclip, X } from 'lucide-react';
import type { IssueDetailPermissions } from './types';
import { Button } from '@/components/ui/button';

interface CommentFormProps {
  permissions: Pick<IssueDetailPermissions, 'canComment' | 'canViewInternalNotes'>;
  isSending?: boolean;
  onSendComment?: (content: string, imageUrl?: string | null, isInternal?: boolean) => void;
  onUploadImage?: (file: File) => Promise<string>;
  onTyping?: () => void;
}

export function CommentForm({
  permissions,
  isSending = false,
  onSendComment,
  onUploadImage,
  onTyping,
}: CommentFormProps) {
  const [input, setInput] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !pendingImageUrl) || isSending || isUploading) return;
    onSendComment?.(input.trim(), pendingImageUrl, isInternal);
    setInput('');
    setPendingImageUrl(null);
    setIsInternal(false);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadImage) return;

    try {
      setIsUploading(true);
      const url = await onUploadImage(file);
      setPendingImageUrl(url);
    } catch (error) {
      console.error('Failed to upload image:', error);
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
      className="border-t border-border bg-card p-3 flex flex-col gap-2"
    >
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
            value={input}
            onChange={handleTyping}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="min-h-[40px] w-full resize-none rounded-xl border border-input bg-background px-4 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50"
            rows={1}
            disabled={isUploading || isSending}
            aria-label="Type a message"
          />
        </div>

        <Button
          type="submit"
          size="icon"
          disabled={(!input.trim() && !pendingImageUrl) || isUploading || isSending}
          className="shrink-0 rounded-xl"
          title="Send message"
          aria-label="Send message"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>

      {permissions.canViewInternalNotes && (
        <div className="flex items-center px-10">
          <label className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={isInternal}
              onChange={(e) => setIsInternal(e.target.checked)}
              disabled={isUploading || isSending}
              className="rounded border-input text-amber-600 focus:ring-amber-600 focus:ring-offset-background cursor-pointer h-3.5 w-3.5"
            />
            Mark as internal note (hidden from student)
          </label>
        </div>
      )}
    </form>
  );
}
