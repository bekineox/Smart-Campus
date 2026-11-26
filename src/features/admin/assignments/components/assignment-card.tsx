import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import type { Issue, Department } from '../hooks/useAssignments';

type AssignmentCardProps = {
  issue: Issue;
  departments: Department[];
  selectedDept: string;
  isPending: boolean;
  onDeptChange: (issueId: string, deptId: string) => void;
  onAssign: (issueId: string) => void;
};

export function AssignmentCard({
  issue,
  departments,
  selectedDept,
  isPending,
  onDeptChange,
  onAssign,
}: AssignmentCardProps) {
  return (
    <Card className="border-border hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden">
      <div className={`h-1.5 w-full ${
        issue.priority === 'CRITICAL'
          ? 'bg-rose-500'
          : issue.priority === 'HIGH'
            ? 'bg-amber-500'
            : issue.priority === 'MEDIUM'
              ? 'bg-sky-500'
              : 'bg-emerald-500'
      }`} />

      <CardHeader className="space-y-2 pt-4">
        <div className="flex justify-between items-center">
          <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
            issue.priority === 'CRITICAL'
              ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
              : issue.priority === 'HIGH'
                ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                : issue.priority === 'MEDIUM'
                  ? 'bg-sky-500/10 text-sky-600 border-sky-500/20'
                  : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
          }`}>
            {issue.priority}
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">
            {new Date(issue.createdAt).toLocaleDateString()}
          </span>
        </div>
        <CardTitle className="text-base font-bold text-foreground line-clamp-1">
          {issue.title}
        </CardTitle>
        <CardDescription className="text-[13px] text-muted-foreground line-clamp-2 leading-relaxed">
          {issue.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0 space-y-4">
        <div className="text-[12px] font-semibold text-muted-foreground bg-secondary/30 p-2.5 rounded-lg grid grid-cols-2 gap-2">
          <div>
            <span className="block text-[10px] uppercase text-muted-foreground/70 font-bold">Category</span>
            <span className="text-foreground font-bold">{issue.category}</span>
          </div>
          <div>
            <span className="block text-[10px] uppercase text-muted-foreground/70 font-bold">Location</span>
            <span className="text-foreground font-bold truncate block" title={issue.location}>{issue.location}</span>
          </div>
        </div>

        <div className="space-y-2 border-t pt-3 border-border/60">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
            Assign Department
          </label>
          <div className="flex flex-col gap-2">
            <select
              value={selectedDept}
              onChange={(e) => onDeptChange(issue.id, e.target.value)}
              className="flex h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">-- Select Department --</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              disabled={!selectedDept || selectedDept === issue.assignedDepartmentId || isPending}
              onClick={() => onAssign(issue.id)}
              className="h-9 font-semibold text-[12px] w-full"
            >
              {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
              Assign to Department
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
