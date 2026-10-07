import { Check } from 'lucide-react';

interface CreateIssueStepIndicatorProps {
  step: number;
}

export function CreateIssueStepIndicator({ step }: CreateIssueStepIndicatorProps) {
  return (
    <div className="flex items-center justify-between mb-8 bg-card border border-border p-4 rounded-xl">
      <div className="flex items-center gap-2">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
          step >= 1 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
        }`}>
          {step > 1 ? <Check className="w-4 h-4" /> : '1'}
        </div>
        <span className={`text-[13px] font-semibold ${step >= 1 ? 'text-foreground' : 'text-muted-foreground'}`}>Details</span>
      </div>
      <div className="h-px bg-border flex-1 mx-4" />
      <div className="flex items-center gap-2">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
          step >= 2 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
        }`}>
          {step > 2 ? <Check className="w-4 h-4" /> : '2'}
        </div>
        <span className={`text-[13px] font-semibold ${step >= 2 ? 'text-foreground' : 'text-muted-foreground'}`}>Context</span>
      </div>
      <div className="h-px bg-border flex-1 mx-4" />
      <div className="flex items-center gap-2">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
          step >= 3 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
        }`}>
          3
        </div>
        <span className={`text-[13px] font-semibold ${step >= 3 ? 'text-foreground' : 'text-muted-foreground'}`}>Evidence</span>
      </div>
    </div>
  );
}
