'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, PauseCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { IssueBlockerInfo, WorkBlockerReason } from '@/shared';
import {
  isBlockerEligibleStatus,
  WORK_BLOCKER_OPTIONS,
} from '@/features/issues/utils/work-blocker';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface IssueBlockerCardProps {
  status: string;
  blocker?: IssueBlockerInfo | null;
  canManage: boolean;
  isSaving?: boolean;
  errorMessage?: string | null;
  onSaveBlocker: (payload: {
    reason: WorkBlockerReason | null;
    etaNote?: string | null;
  }) => void;
}

export function IssueBlockerCard({
  status,
  blocker = null,
  canManage,
  isSaving = false,
  errorMessage = null,
  onSaveBlocker,
}: IssueBlockerCardProps) {
  const [selectedReason, setSelectedReason] = useState<WorkBlockerReason>(
    blocker?.reason ?? 'WAITING_PARTS'
  );
  const [etaNote, setEtaNote] = useState(blocker?.etaNote ?? '');

  useEffect(() => {
    if (blocker) {
      setSelectedReason(blocker.reason);
      setEtaNote(blocker.etaNote ?? '');
    } else {
      setEtaNote('');
    }
  }, [blocker]);

  if (!canManage || !isBlockerEligibleStatus(status)) {
    return null;
  }

  const activeOption =
    WORK_BLOCKER_OPTIONS.find((o) => o.reason === selectedReason) ??
    WORK_BLOCKER_OPTIONS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveBlocker({
      reason: selectedReason,
      etaNote: etaNote.trim() || null,
    });
  };

  return (
    <Card className="shadow-xs" elevation="primary">
      <CardContent className="space-y-3.5 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
              <PauseCircle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              Work Blocker Tag
            </h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Flag why work is paused with an optional ETA visible to managers, admins, and students.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Select work blocker reason">
            {WORK_BLOCKER_OPTIONS.map((option) => {
              const isSelected = selectedReason === option.reason;
              return (
                <button
                  key={option.reason}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isSaving}
                  onClick={() => setSelectedReason(option.reason)}
                  className={cn(
                    'rounded-md border px-3 py-2 text-left transition-colors',
                    isSelected
                      ? 'border-primary bg-primary/[0.06] text-foreground ring-1 ring-primary/30'
                      : 'border-border bg-background text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                  )}
                >
                  <p className={cn('text-[13px] font-semibold', isSelected && 'text-primary')}>
                    {option.label}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="blocker-eta-note" className="text-[12px] font-medium text-muted-foreground">
              Optional ETA / Access Note
            </Label>
            <Input
              id="blocker-eta-note"
              value={etaNote}
              onChange={(e) => setEtaNote(e.target.value)}
              maxLength={240}
              disabled={isSaving}
              placeholder={activeOption.etaPlaceholder}
              className="h-9 text-[13px]"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="text-[12px] font-medium text-destructive">
              {errorMessage}
            </p>
          )}

          <div className="flex flex-col gap-2 pt-0.5">
            <Button
              type="submit"
              size="sm"
              variant={blocker ? 'outline' : 'default'}
              disabled={isSaving}
              className="w-full text-[13px] font-semibold"
            >
              {isSaving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {blocker ? 'Update Work Blocker' : 'Tag Work Blocker'}
            </Button>

            {blocker && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isSaving}
                onClick={() => onSaveBlocker({ reason: null, etaNote: null })}
                className="w-full gap-1.5 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Clear Blocker (Resume Work)
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
