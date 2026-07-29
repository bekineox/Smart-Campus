import { cn } from '@/lib/utils';
import { GraduationCap } from 'lucide-react';

export type StudentCardStudent = {
  id: string;
  name: string;
  email?: string | null;
  department?: string | { name?: string | null } | null;
  className?: string;
};

export type StudentCardProps = {
  student: StudentCardStudent;
  className?: string;
};

/** Compact presentational card with a student's core details. */
export function StudentCard({ student, className }: StudentCardProps) {
  const departmentName =
    typeof student.department === 'string'
      ? student.department
      : student.department?.name ?? null;

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-card',
        className,
      )}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <GraduationCap className="size-4" aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{student.name}</p>
        {student.email && (
          <p className="truncate text-xs text-muted-foreground">{student.email}</p>
        )}
        {departmentName && (
          <p className="truncate text-xs text-muted-foreground">{departmentName}</p>
        )}
      </div>
    </div>
  );
}
