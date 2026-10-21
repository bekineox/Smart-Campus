import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card , CardContent} from '@/components/ui/card';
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
    <Card>
      <CardContent className="p-5">
      <div className="mb-4">
        <h2 className="text-[15px] font-semibold text-foreground">Next Action</h2>
        <p className="text-[12px] text-muted-foreground mt-1">
          Update the current status of this issue.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        {nextStatuses.map((nextStatus) => {
          const needsPhoto = nextStatus === 'VERIFICATION' && !hasPhoto;
          return (
            <div key={nextStatus} className="flex flex-col gap-1 w-full">
              <Button
                variant={nextStatus === 'REJECTED' ? 'outline' : 'default'}
                size="sm"
                onClick={() => onStatusChange?.(nextStatus)}
                disabled={isUpdating || needsPhoto}
                className="justify-start text-[12px] font-semibold w-full"
              >
                {isUpdating ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
                Mark as {nextStatus.replaceAll('_', ' ').toLowerCase()}
              </Button>
              {needsPhoto && (
                <p className="text-[10px] text-amber-600 font-medium">⚠️ Completion photo required</p>
              )}
            </div>
          );
        })}
      </div>
    </CardContent>
    </Card>
  );
}
