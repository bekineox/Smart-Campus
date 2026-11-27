import {
  Clock,
  Lock,
  PackageX,
  PauseCircle,
  ShieldAlert,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { IssueBlockerInfo, WorkBlockerReason } from '@/shared';
import { getWorkBlockerMeta } from '@/features/issues/utils/work-blocker';

const BLOCKER_ICONS: Record<WorkBlockerReason, LucideIcon> = {
  WAITING_PARTS: PackageX,
  EXTERNAL_VENDOR: Truck,
  ACCESS_LOCKED: Lock,
  SAFETY_ISOLATION: ShieldAlert,
};

export function WorkBlockerBadge({
  blocker,
  compact = false,
  showEta = false,
  className,
}: {
  blocker: IssueBlockerInfo;
  compact?: boolean;
  showEta?: boolean;
  className?: string;
}) {
  const meta = getWorkBlockerMeta(blocker.reason);
  const Icon = BLOCKER_ICONS[blocker.reason] ?? PauseCircle;

  return (
    <span
      role="status"
      aria-label={`Work blocker: ${meta.label}${blocker.etaNote ? ` — ETA: ${blocker.etaNote}` : ''}`}
      title={
        blocker.etaNote
          ? `${meta.label} · ETA: ${blocker.etaNote}`
          : meta.label
      }
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight',
        meta.chipClassName,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
      {showEta && blocker.etaNote && (
        <span className="max-w-[160px] truncate font-normal opacity-90">
          · {blocker.etaNote}
        </span>
      )}
    </span>
  );
}

export function WorkBlockerBanner({
  blocker,
  className,
}: {
  blocker: IssueBlockerInfo;
  className?: string;
}) {
  const meta = getWorkBlockerMeta(blocker.reason);
  const Icon = BLOCKER_ICONS[blocker.reason] ?? PauseCircle;

  return (
    <section
      role="status"
      aria-label="Current work blocker"
      className={cn(
        'flex flex-col gap-2 rounded-lg border px-4 py-3 sm:flex-row sm:items-start sm:justify-between',
        meta.chipClassName,
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[13px] font-semibold">
              Work On Hold: {meta.label}
            </p>
            <span className="text-[11px] opacity-80">
              Flagged {formatRelativeTime(blocker.setAt)}
              {blocker.setByName ? ` by ${blocker.setByName}` : ''}
            </span>
          </div>
          <p className="text-[12px] opacity-90">{meta.description}</p>
          {blocker.etaNote && (
            <p className="mt-1 inline-flex items-center gap-1.5 rounded bg-background/60 px-2 py-0.5 text-[12px] font-medium text-foreground">
              <Clock className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
              <span>ETA / Update: {blocker.etaNote}</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
