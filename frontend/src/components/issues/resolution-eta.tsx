import { Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type ResolutionETAProps = {
  status: string;
  estimatedAt?: string | null;
};

export function ResolutionETA({ status, estimatedAt }: ResolutionETAProps) {
  const getContent = () => {
    if (estimatedAt) {
      return {
        text: estimatedAt,
        icon: Clock,
        style: 'text-foreground',
        bgStyle: 'bg-card',
      };
    }

    switch (status) {
      case 'RESOLVED':
        return {
          text: 'Resolved',
          icon: CheckCircle2,
          style: 'text-emerald-600',
          bgStyle: 'bg-emerald-500/5',
        };
      case 'IN_PROGRESS':
        return {
          text: 'Estimated: Today 5:00 PM',
          icon: Clock,
          style: 'text-foreground',
          bgStyle: 'bg-card',
        };
      case 'VERIFICATION':
        return {
          text: 'Awaiting student confirmation',
          icon: AlertCircle,
          style: 'text-amber-600',
          bgStyle: 'bg-amber-500/5',
        };
      case 'REPORTED':
      case 'ASSIGNED':
      default:
        return {
          text: 'No ETA available',
          icon: Clock,
          style: 'text-muted-foreground',
          bgStyle: 'bg-muted/20',
        };
    }
  };

  const content = getContent();
  const Icon = content.icon;

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-card">
      <h3 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-foreground">
        <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
        Resolution ETA
      </h3>
      <div className={cn('flex items-center gap-3 rounded-lg p-3', content.bgStyle)}>
        <Icon className={cn('h-5 w-5 flex-shrink-0', content.style)} />
        <span className={cn('text-[14px] font-semibold', content.style)}>{content.text}</span>
      </div>
    </div>
  );
}
