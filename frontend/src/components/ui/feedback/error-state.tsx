import * as React from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle, RotateCcw, X } from 'lucide-react';

interface ErrorStateProps extends React.ComponentProps<'div'> {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function ErrorState({
  className,
  title = 'Something went wrong',
  description = 'An error occurred while loading this content. Please try again.',
  action,
  ...props
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-destructive/25 bg-destructive/5 px-6 py-14 text-center',
        className
      )}
      {...props}
    >
      <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-lg border border-destructive/25 bg-destructive/10">
        <AlertCircle className="h-4 w-4 text-destructive" />
      </div>
      <h3 className="text-[15px] font-semibold tracking-tight text-foreground">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface InlineErrorAlertProps extends React.ComponentProps<'div'> {
  message?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
}

export function InlineErrorAlert({
  className,
  message,
  onRetry,
  retryLabel = 'Try again',
  onDismiss,
  ...props
}: InlineErrorAlertProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start justify-between gap-2.5 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-[12.5px] font-medium text-destructive',
        className
      )}
      {...props}
    >
      <div className="flex min-w-0 items-start gap-2">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="break-words">{message}</span>
      </div>
      {(onRetry || onDismiss) && (
        <div className="flex shrink-0 items-center gap-1.5">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px] font-semibold underline-offset-2 hover:bg-destructive/10 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {retryLabel}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss error"
              className="rounded p-0.5 hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
