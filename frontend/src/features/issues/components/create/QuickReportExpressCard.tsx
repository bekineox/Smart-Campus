'use client';

import { useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  QrCode,
  Send,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { QrScanContext } from '@/features/issues/utils/qr-location';
import {
  getQuickSymptomsForCategory,
  type QuickSymptomPreset,
} from '@/features/issues/utils/quick-report-presets';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';
import { formatCategoryLabel } from '@/features/issues/utils/categories';
import type { DuplicateCandidate, UploadedFile } from '@/features/issues/hooks/useCreateIssue';
import { DuplicateCandidatesList } from '@/features/issues/components/create/DuplicateCandidatesList';

const PRIORITIES: Array<{ value: string; label: string }> = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

interface QuickReportExpressCardProps {
  qrContext: QrScanContext | null;
  category: string;
  setCategory: (val: string) => void;
  title: string;
  setTitle: (val: string) => void;
  description: string;
  setDescription: (val: string) => void;
  location: string;
  setLocation: (val: string) => void;
  priority: string;
  setPriority: (val: string) => void;
  selectedSymptomId: string | null;
  onApplySymptom: (symptom: QuickSymptomPreset) => void;
  selectedFiles: UploadedFile[];
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => void;
  error: string;
  isSubmitting: boolean;
  duplicateCandidates?: DuplicateCandidate[];
  isCheckingDuplicates?: boolean;
  supportingDuplicateId?: string | null;
  pendingDuplicateReview?: boolean;
  onSupportDuplicate?: (issueId: string) => void;
  markAffectedOnSupport?: boolean;
  onMarkAffectedChange?: (next: boolean) => void;
  onOpenScanner: () => void;
  onSubmit: () => void;
  onSwitchToFullForm: () => void;
}

export function QuickReportExpressCard({
  qrContext,
  category,
  setCategory,
  title,
  setTitle,
  description,
  setDescription,
  location,
  setLocation,
  priority,
  setPriority,
  selectedSymptomId,
  onApplySymptom,
  selectedFiles,
  handleFileChange,
  removeFile,
  error,
  isSubmitting,
  duplicateCandidates = [],
  isCheckingDuplicates = false,
  supportingDuplicateId = null,
  pendingDuplicateReview = false,
  onSupportDuplicate,
  markAffectedOnSupport = true,
  onMarkAffectedChange,
  onOpenScanner,
  onSubmit,
  onSwitchToFullForm,
}: QuickReportExpressCardProps) {
  const [showCustomDetails, setShowCustomDetails] = useState(false);
  const { reportableCategories } = useIssueCategories();
  const symptoms = getQuickSymptomsForCategory(category);
  const categoryTabs = reportableCategories.some((c) => c.value === category)
    ? reportableCategories
    : [
        ...reportableCategories,
        {
          value: category,
          label: formatCategoryLabel(category),
          emoji: '🛠️',
          prefix: 'ISS',
          departmentId: null,
          departmentName: null,
          isOperational: true,
          isCore: false,
          isReportable: true,
        },
      ];

  return (
    <Card className="border-primary/30 shadow-xs">
      <CardHeader className="flex flex-col gap-2 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[12px] font-semibold text-amber-800 dark:text-amber-300">
              <Zap className="h-3 w-3" aria-hidden="true" />
              15-Second Quick Report
            </span>
            {qrContext?.assetId && (
              <span className="rounded border border-primary/25 bg-primary/5 px-2 py-0.5 font-mono text-[12px] font-semibold text-primary">
                {qrContext.assetId}
              </span>
            )}
          </div>
          <CardTitle className="mt-1.5 text-[17px] font-semibold">
            Scan sticker, tap symptom, snap photo, submit
          </CardTitle>
          <CardDescription className="text-[13px]">
            Location and category pre-fill automatically from your asset QR sticker.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onSwitchToFullForm}
          className="self-start text-[12px] text-muted-foreground hover:text-foreground sm:self-center"
        >
          Switch to 3-step form
        </Button>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-[13px] font-medium text-destructive"
          >
            {error}
          </div>
        )}

        {/* 1. Scanned Location / Category */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="quick-location-input" className="text-[13px] font-semibold">
              1. Asset & Location
            </Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenScanner}
              className="h-9 gap-1.5 px-3 text-[12px] sm:h-8"
            >
              <QrCode className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              {qrContext ? 'Rescan QR' : 'Scan Asset QR'}
            </Button>
          </div>

          <div className="relative">
            <MapPin
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="quick-location-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Building, floor, room (or scan sticker above)"
              className="h-9 pl-8 text-[13px]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Issue category">
            {categoryTabs.map((cat) => {
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  aria-pressed={active}
                  className={cn(
                    'touch-target rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer',
                    active
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-secondary/25 text-muted-foreground hover:text-foreground'
                  )}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Quick-fill Symptom Chips */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-foreground">
              2. Tap what is wrong
            </span>
            <button
              type="button"
              onClick={() => setShowCustomDetails((v) => !v)}
              className="touch-target inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline cursor-pointer"
            >
              {showCustomDetails ? (
                <>
                  Hide note details <ChevronUp className="h-3 w-3" />
                </>
              ) : (
                <>
                  Customize title / note <ChevronDown className="h-3 w-3" />
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {symptoms.map((symptom) => {
              const isSelected = selectedSymptomId === symptom.id;
              return (
                <button
                  key={symptom.id}
                  type="button"
                  onClick={() => onApplySymptom(symptom)}
                  aria-pressed={isSelected}
                  className={cn(
                    'touch-target flex items-center justify-between gap-2 rounded-lg border px-3.5 py-3 text-left transition-colors cursor-pointer',
                    isSelected
                      ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/30'
                      : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/30'
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-foreground">
                      {symptom.label}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      Default urgency: {symptom.defaultPriority}
                    </p>
                  </div>
                  {isSelected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {(title || description) && !showCustomDetails && (
            <div className="rounded-lg border border-border/80 bg-secondary/25 px-3 py-2 text-[12px]">
              <p className="font-semibold text-foreground">Summary: {title || 'Untitled'}</p>
              {description && (
                <p className="mt-0.5 line-clamp-2 text-muted-foreground">{description}</p>
              )}
            </div>
          )}

          {showCustomDetails && (
            <div className="space-y-3 rounded-lg border border-border bg-secondary/20 p-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="quick-title-input" className="text-[12px] font-medium">
                    Issue Title
                  </Label>
                  <span className="text-[12px] tabular-nums text-muted-foreground">
                    {title.length}/100
                  </span>
                </div>
                <Input
                  id="quick-title-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  placeholder="Short problem title"
                  className="h-9 text-[13px]"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="quick-description-input" className="text-[12px] font-medium">
                  Description
                </Label>
                <Textarea
                  id="quick-description-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add extra detail for the technician..."
                  className="min-h-[72px] resize-none text-[13px]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] font-medium text-muted-foreground mr-1">
                  Urgency:
                </span>
                {PRIORITIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setPriority(item.value)}
                    className={cn(
                      'touch-target rounded border px-3 py-1.5 text-[12px] font-medium cursor-pointer',
                      priority === item.value
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Photo + Instant Submit */}
        <div className="space-y-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-foreground">
              3. Snap photo (optional) & submit
            </span>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <label className="touch-target inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-primary/10 sm:flex-none sm:border-border sm:bg-card sm:px-3 sm:text-[12px] sm:font-medium sm:hover:bg-secondary/50">
                <Camera className="h-4 w-4 text-primary" aria-hidden="true" />
                Take Photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <label className="touch-target inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-secondary/50 sm:flex-none sm:px-3 sm:text-[12px] sm:font-medium">
                <Upload className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Upload File
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {selectedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedFiles.map((fileObj, idx) => (
                <div
                  key={idx}
                  className="relative h-20 w-20 overflow-hidden rounded-lg border border-border bg-muted sm:h-16 sm:w-16"
                >
                  <img
                    src={fileObj.previewUrl}
                    alt={`Attached issue preview ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label={`Remove attached photo ${idx + 1}`}
                    className="touch-icon absolute right-0.5 top-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {isCheckingDuplicates && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/20 p-3 text-[13px] text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Checking for similar active reports...
            </div>
          )}

          {duplicateCandidates.length > 0 && (
            <DuplicateCandidatesList
              candidates={duplicateCandidates}
              supportingId={supportingDuplicateId}
              onSupportDuplicate={onSupportDuplicate}
              markAffected={markAffectedOnSupport}
              onMarkAffectedChange={onMarkAffectedChange}
            />
          )}

          {pendingDuplicateReview && duplicateCandidates.length > 0 && (
            <p className="text-[12px] font-medium text-amber-800 dark:text-amber-300">
              Similar active issues were found above. Support an existing ticket or submit again if this is a separate issue.
            </p>
          )}

          <Button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting || isCheckingDuplicates || Boolean(supportingDuplicateId)}
            className="h-11 w-full gap-2 text-[14px] font-semibold"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Submitting Report...
              </>
            ) : isCheckingDuplicates ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Checking Duplicates...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                {pendingDuplicateReview && duplicateCandidates.length > 0
                  ? 'Submit New Report Anyway'
                  : 'Submit Report Now'}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
