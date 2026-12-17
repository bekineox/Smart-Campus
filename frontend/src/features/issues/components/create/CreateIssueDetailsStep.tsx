import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  getQuickSymptomsForCategory,
  type QuickSymptomPreset,
} from '@/features/issues/utils/quick-report-presets';
import { useIssueCategories } from '@/features/issues/hooks/use-issue-categories';

interface CreateIssueDetailsStepProps {
  title: string;
  setTitle: (val: string) => void;
  description: string;
  setDescription: (val: string) => void;
  category: string;
  setCategory: (val: string) => void;
  selectedSymptomId?: string | null;
  onApplySymptom?: (symptom: QuickSymptomPreset) => void;
}

export function CreateIssueDetailsStep({
  title,
  setTitle,
  description,
  setDescription,
  category,
  setCategory,
  selectedSymptomId = null,
  onApplySymptom,
}: CreateIssueDetailsStepProps) {
  const { reportableCategories } = useIssueCategories();
  const quickSymptoms = getQuickSymptomsForCategory(category);

  const hasCurrentInList = reportableCategories.some((c) => c.value === category);
  const categoryOptions = hasCurrentInList
    ? reportableCategories
    : [
        ...reportableCategories,
        {
          value: category,
          label: category,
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
    <div className="space-y-5">
      <div className="space-y-2">
        <Label className="text-[13px] font-medium">Category</Label>
        <select
          className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categoryOptions.map((c) => (
            <option key={c.value} value={c.value}>
              {c.emoji} {c.label}
            </option>
          ))}
        </select>
      </div>

      {onApplySymptom && (
        <div className="space-y-2 rounded-lg border border-border/80 bg-secondary/20 p-3">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
            <Zap className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            Quick-fill common symptoms
          </p>
          <div className="flex flex-wrap gap-1.5">
            {quickSymptoms.map((symptom) => {
              const isSelected = selectedSymptomId === symptom.id;
              return (
                <button
                  key={symptom.id}
                  type="button"
                  onClick={() => onApplySymptom(symptom)}
                  aria-pressed={isSelected}
                  className={cn(
                    'touch-target rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer',
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-primary/5'
                  )}
                >
                  {symptom.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="issue-title-input" className="text-[13px] font-medium">
            Issue Title
          </Label>
          <span className="text-[12px] tabular-nums text-muted-foreground">
            {title.length}/100
          </span>
        </div>
        <Input
          id="issue-title-input"
          placeholder="e.g. Broken AC in Library Room 3"
          className="h-10"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          required
        />
      </div>

      <div className="space-y-2">
        <Label className="text-[13px] font-medium">Description</Label>
        <Textarea
          placeholder="Describe the issue in detail..."
          className="min-h-[120px] resize-none"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
    </div>
  );
}
