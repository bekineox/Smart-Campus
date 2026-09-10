import * as React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps extends React.ComponentProps<'div'> {
  message?: string;
}

export function LoadingState({
  className,
  message = 'Loading...',
  ...props
}: LoadingStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-border bg-card py-16 px-6 text-center shadow-sm',
        className
      )}
      {...props}
    >
      <Loader2 className="mb-4 h-8 w-8 animate-spin text-muted-foreground" />
      <p className="text-sm font-medium text-foreground">{message}</p>
    </div>
  );
}
