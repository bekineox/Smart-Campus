'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ShieldAlert, Loader2, Check, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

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

  const { data: issues = [], isLoading: isIssuesLoading, refetch: refetchIssues, isFetching } = useQuery<Issue[]>({
    queryKey: ['admin-issues-assignments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/issues', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch issues');
      const json = await res.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  const { data: departments = [], isLoading: isDeptsLoading } = useQuery<Department[]>({
    queryKey: ['admin-departments'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch departments');
      const allDepts = await res.json();
      return allDepts.filter((dept: any) => dept.isOperational);
    },
    enabled: !!token,
  });

  const assignMutation = useMutation({
    mutationFn: async ({ issueId, departmentId }: { issueId: string; departmentId: string }) => {
      const res = await fetchWithAuth(`/api/issues/${issueId}`, {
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
      const json = await res.json();
      return json.data ?? json;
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

  // Filter issues that are not assigned to a department yet, and are not resolved or rejected
  const unassignedIssues = issues.filter(
    (issue) => !issue.assignedDepartmentId && issue.status !== 'RESOLVED' && issue.status !== 'REJECTED'
  );

  // Sort issues: CRITICAL first, then HIGH, then MEDIUM, then LOW. If equal, newest first.
  const priorityWeight = {
    CRITICAL: 4,
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  };

  const sortedIssues = [...unassignedIssues].sort((a, b) => {
    const weightA = priorityWeight[a.priority as keyof typeof priorityWeight] || 0;
    const weightB = priorityWeight[b.priority as keyof typeof priorityWeight] || 0;
    if (weightA !== weightB) {
      return weightB - weightA;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const isLoading = isIssuesLoading || isDeptsLoading;

  if (!token) return null;

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assign Issues</h1>
          <p className="text-muted-foreground mt-1">Assign reported campus issues to specialized departments.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetchIssues()}
          disabled={isFetching}
          className="flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Reload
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
      ) : sortedIssues.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-card border rounded-xl">
          <ShieldAlert className="w-10 h-10 text-muted-foreground opacity-40 mb-3" />
          <h4 className="text-base font-semibold">No issues require assignment</h4>
          <p className="text-sm text-muted-foreground mt-1">All current campus issues are assigned or resolved.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedIssues.map((issue) => {
            const currentSelected = selectedDepts[issue.id] || issue.assignedDepartmentId || '';
            const isPendingMutation = assignMutation.isPending && assignMutation.variables?.issueId === issue.id;

            return (
              <Card key={issue.id} className="border-border hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden">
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
                        value={currentSelected}
                        onChange={(e) => handleDeptChange(issue.id, e.target.value)}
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
                        disabled={!selectedDepts[issue.id] || selectedDepts[issue.id] === issue.assignedDepartmentId || isPendingMutation}
                        onClick={() => handleAssign(issue.id)}
                        className="h-9 font-semibold text-[12px] w-full"
                      >
                        {isPendingMutation ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                        Assign to Department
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
