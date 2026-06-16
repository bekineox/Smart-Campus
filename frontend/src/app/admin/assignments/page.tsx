'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ShieldAlert, Loader2, Check, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { badgeVariants } from '@/components/ui/badge';

type Issue = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  location: string;
  assignedDepartmentId?: string | null;
  assignedDepartment?: { name: string } | null;
  createdAt: string;
};

type Department = {
  id: string;
  name: string;
};

export default function AssignmentsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [selectedDepts, setSelectedDepts] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  const { data: issues = [], isLoading: isIssuesLoading, refetch: refetchIssues } = useQuery<Issue[]>({
    queryKey: ['admin-issues-assignments'],
    queryFn: async () => {
      const res = await fetch('http://localhost:3001/api/issues', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch issues');
      return res.json();
    },
    enabled: !!token,
  });

  const { data: departments = [], isLoading: isDeptsLoading } = useQuery<Department[]>({
    queryKey: ['admin-departments'],
    queryFn: async () => {
      const res = await fetch('http://localhost:3001/api/auth/departments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch departments');
      return res.json();
    },
    enabled: !!token,
  });

  const assignMutation = useMutation({
    mutationFn: async ({ issueId, departmentId }: { issueId: string; departmentId: string }) => {
      const res = await fetch(`http://localhost:3001/api/issues/${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          assignedDepartmentId: departmentId,
          status: 'ASSIGNED',
        }),
      });
      if (!res.ok) throw new Error('Failed to assign issue');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-issues-assignments'] });
      setSuccessMsg('Issue assigned successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Error assigning issue');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleAssign = (issueId: string) => {
    const deptId = selectedDepts[issueId];
    if (!deptId) return;
    assignMutation.mutate({ issueId, departmentId: deptId });
  };

  const handleDeptChange = (issueId: string, deptId: string) => {
    setSelectedDepts((prev) => ({ ...prev, [issueId]: deptId }));
  };

  // Filter issues that are not resolved or rejected
  const unassignedIssues = issues.filter(
    (issue) => issue.status !== 'RESOLVED' && issue.status !== 'REJECTED'
  );

  const isLoading = isIssuesLoading || isDeptsLoading;

  if (!token) return null;

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assign Issues</h1>
          <p className="text-muted-foreground mt-1">Assign reported campus issues to specialized departments.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetchIssues()} className="flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Reload
        </Button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-lg text-[13px] font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg text-[13px] font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border rounded-xl">
          <Loader2 className="w-8 h-8 animate-spin mb-3 text-primary" />
          <p className="text-sm font-medium">Loading issue assignments...</p>
        </div>
      ) : unassignedIssues.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-card border rounded-xl">
          <ShieldAlert className="w-10 h-10 text-muted-foreground opacity-40 mb-3" />
          <h4 className="text-base font-semibold">No issues require assignment</h4>
          <p className="text-sm text-muted-foreground mt-1">All current campus issues are assigned or resolved.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {unassignedIssues.map((issue) => {
            const currentSelected = selectedDepts[issue.id] || issue.assignedDepartmentId || '';
            const isPendingMutation = assignMutation.isPending && assignMutation.variables?.issueId === issue.id;

            return (
              <Card key={issue.id} className="border-border shadow-sm flex flex-col justify-between">
                <CardHeader>
                  <div className="flex justify-between items-start gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      issue.priority === 'CRITICAL' || issue.priority === 'HIGH'
                        ? 'bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}>
                      {issue.priority}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(issue.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <CardTitle className="text-base font-bold text-foreground mt-2 line-clamp-1">
                    {issue.title}
                  </CardTitle>
                  <CardDescription className="text-[13px] text-muted-foreground line-clamp-2 mt-1">
                    {issue.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 space-y-4">
                  <div className="text-[12px] font-medium text-muted-foreground flex justify-between">
                    <span>Category: <strong className="text-foreground">{issue.category}</strong></span>
                    <span>Location: <strong className="text-foreground">{issue.location}</strong></span>
                  </div>

                  <div className="space-y-1.5 border-t pt-3 border-border/60">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Assign Department
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={currentSelected}
                        onChange={(e) => handleDeptChange(issue.id, e.target.value)}
                        className="flex h-9 flex-1 rounded-lg border border-input bg-card px-2.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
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
                        disabled={!selectedDepts[issue.id] || selectedDepts[issue.id] === issue.assignedDepartmentId || isPendingMutation}
                        onClick={() => handleAssign(issue.id)}
                        className="h-9 font-semibold text-[12px] px-3.5"
                      >
                        {isPendingMutation ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Assign'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
