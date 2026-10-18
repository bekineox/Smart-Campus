"use client";

import { Building2, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Card , CardContent} from '@/components/ui/card';

interface DepartmentWorkloadStats {
  total: number;
  resolved: number;
  active: number;
}

export function DepartmentWorkloadWidget({
  departmentRows,
  isLoading,
}: {
  departmentRows: [string, DepartmentWorkloadStats][];
  isLoading?: boolean;
}) {
  const router = useRouter();

  return (
    <Card>
      <CardContent className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-muted-foreground">Department Summary</p>
          <h2 className="mt-1 text-[18px] font-bold text-foreground">Workload</h2>
        </div>
        <Building2 className="h-5 w-5 text-primary" />
      </div>

      <div className="space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            <span className="text-[13px] font-medium">Loading summary</span>
          </div>
        ) : departmentRows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-secondary/30 px-4 py-6 text-center">
            <p className="text-[13px] font-semibold text-foreground">No department data</p>
            <p className="mt-1 text-[12px] text-muted-foreground">Assigned issues will be grouped here.</p>
          </div>
        ) : (
          departmentRows.map(([department, stats]) => {
            const progress = stats.total ? Math.round((stats.resolved / stats.total) * 100) : 0;

            return (
              <div
                key={department}
                onClick={() => {
                  const categoryKey = department.toUpperCase();
                  router.push(`/admin/issues?category=${categoryKey}`);
                }}
                className="border-b border-border pb-3 last:border-b-0 last:pb-0 cursor-pointer p-2 -mx-2 hover:bg-secondary/40 rounded-lg transition-colors group"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-[13px] font-medium text-foreground group-hover:text-primary transition-colors">{department}</p>
                  <p className="text-[12px] font-semibold text-muted-foreground">{stats.total} total</p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                  <span>{stats.active} active</span>
                  <span>{progress}% resolved</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </CardContent>
    </Card>
  );
}
