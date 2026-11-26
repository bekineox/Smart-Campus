import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { IssueStatus, IssueDetailPermissions } from './types';

const STATUS_TRANSITIONS: Record<IssueStatus, IssueStatus[]> = {
  REPORTED: ['ASSIGNED', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['VERIFICATION'],
  VERIFICATION: [],
  RESOLVED: [],
  REJECTED: [],
};

interface IssueActionsProps {
  status: IssueStatus;
  permissions: Pick<IssueDetailPermissions, 'canChangeStatus'>;
  isUpdating?: boolean;
  hasPhoto?: boolean;
  onStatusChange?: (status: IssueStatus) => void;
}

export function IssueActions({
  status,
  permissions,
  isUpdating = false,
  hasPhoto = false,
  onStatusChange,
}: IssueActionsProps) {
  const nextStatuses = permissions.canChangeStatus ? (STATUS_TRANSITIONS[status] ?? []) : [];

  if (nextStatuses.length === 0) {
    return null;
  }

  return (
    <Card className="shadow-xs">
      <CardContent className="p-5">
        <div className="mb-3.5">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workflow Action
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Advance this ticket to its next lifecycle stage.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          {nextStatuses.map((nextStatus) => {
            const needsPhoto = nextStatus === 'VERIFICATION' && !hasPhoto;
            return (
              <div key={nextStatus} className="flex w-full flex-col gap-1.5">
                <Button
                  variant={nextStatus === 'REJECTED' ? 'outline' : 'default'}
                  size="sm"
                  onClick={() => onStatusChange?.(nextStatus)}
                  disabled={isUpdating || needsPhoto}
                  className="w-full justify-start text-[12.5px] font-semibold capitalize"
                >
                  {isUpdating ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                  Mark as {nextStatus.replaceAll('_', ' ').toLowerCase()}
                </Button>
                {needsPhoto && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Upload completion photo before verification
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
