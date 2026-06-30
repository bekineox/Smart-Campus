import { Activity, CheckCircle2, Circle, User, Building2, Clock, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ActivityEvent = {
  id: string;
  icon: string;
  title: string;
  description: string;
  timestamp: string;
  actor?: string;
};

const iconMap: Record<string, React.ElementType> = {
  activity: Activity,
  check: CheckCircle2,
  circle: Circle,
  user: User,
  building: Building2,
  clock: Clock,
  message: MessageSquare,
};

export function ActivityFeed({ events, className }: { events: ActivityEvent[]; className?: string }) {
  if (events.length === 0) {
    return (
      <div className={cn('rounded-xl border border-border bg-card p-5 shadow-card', className)}>
        <h3 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-foreground">
          <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
          Activity Feed
        </h3>
        <div className="rounded-lg border border-dashed border-border bg-secondary/30 p-4 text-center">
          <p className="text-[13px] text-muted-foreground">No activity recorded yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('rounded-xl border border-border bg-card p-5 shadow-card', className)}>
      <h3 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-foreground">
        <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
        Activity Feed
      </h3>
      <ol className="relative ml-3 space-y-6 border-l-2 border-border py-2 pl-6">
        {events.map((event, index) => {
          const Icon = iconMap[event.icon] ?? Activity;
          const isLast = index === events.length - 1;

          return (
            <li key={event.id} className="relative">
              <span
                className={cn(
                  'absolute -left-[31px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-card',
                  isLast ? 'bg-primary' : 'bg-primary/40'
                )}
                aria-hidden="true"
              >
                <Icon className="h-3 w-3 text-white" />
              </span>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-bold text-foreground">{event.title}</p>
                  <time className="font-mono text-[10px] font-medium text-muted-foreground">
                    {event.timestamp}
                  </time>
                </div>
                <p className="text-[12px] leading-relaxed text-secondary-foreground">{event.description}</p>
                {event.actor && (
                  <p className="text-[11px] font-medium text-muted-foreground">by {event.actor}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
