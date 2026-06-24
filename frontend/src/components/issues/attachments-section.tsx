import { FileText, Image, Video, Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';

export type MediaItem = { url: string; type: 'image' | 'video' };

export function AttachmentsSection({ media, className }: { media: MediaItem[]; className?: string }) {
  if (media.length === 0) {
    return (
      <div className={cn('rounded-xl border border-border bg-card p-5 shadow-card', className)}>
        <h3 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-foreground">
          <Paperclip className="h-4 w-4 text-primary" aria-hidden="true" />
          Attachments
        </h3>
        <div className="rounded-lg border border-dashed border-border bg-secondary/30 p-4 text-center">
          <p className="text-[13px] text-muted-foreground">No attachments available</p>
        </div>
      </div>
    );
  }

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'video':
        return <Video className="h-4 w-4" />;
      case 'image':
        return <Image className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getFileTypeLabel = (type: string) => {
    switch (type) {
      case 'video':
        return 'Video';
      case 'image':
        return 'Image';
      default:
        return 'File';
    }
  };

  return (
    <div className={cn('rounded-xl border border-border bg-card p-5 shadow-card', className)}>
      <h3 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-foreground">
        <Paperclip className="h-4 w-4 text-primary" aria-hidden="true" />
        Attachments
      </h3>
      <div className="space-y-2">
        {media.map((item, index) => (
          <a
            key={`${item.url}-${index}`}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg border border-border bg-secondary/30 p-3 transition-colors hover:bg-secondary/50"
          >
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              {getFileIcon(item.type)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">
                {getFileTypeLabel(item.type)} {index + 1}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">{item.url}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
