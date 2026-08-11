'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Building2, Plus, Loader2, Check, AlertCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type Department = {
  id: string;
  name: string;
};

export default function DepartmentsAdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [newDeptName, setNewDeptName] = useState('');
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

  const { data: departments = [], isLoading } = useQuery<Department[]>({
    queryKey: ['admin-departments-list'],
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

  const createDeptMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetchWithAuth('/api/users/departments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to create department');
      }
      const json = await res.json();
      return json.data ?? json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      setNewDeptName('');
      setSuccessMsg('Department created successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to create department');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const deleteDeptMutation = useMutation({
    mutationFn: async (deptId: string) => {
      const res = await fetchWithAuth(`/api/users/departments/${deptId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete department');
      }
      const json = await res.json();
      return json.data ?? json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      setSuccessMsg('Department deleted successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Failed to delete department');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleCreateDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    createDeptMutation.mutate(newDeptName.trim());
  };

  const handleDeleteDept = (id: string) => {
    if (window.confirm('Are you sure you want to delete this department?')) {
      deleteDeptMutation.mutate(id);
    }
  };

  if (!token) return null;

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Departments</h1>
        <p className="text-muted-foreground mt-1">Manage campus departments and oversight teams.</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column - Department list */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Registered Departments</CardTitle>
              <CardDescription>A list of departments responding to campus service reports.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground">
                  <Loader2 className="w-6 h-6 animate-spin mr-2 text-primary" /> Loading departments...
                </div>
              ) : departments.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-6">No departments registered yet.</p>
              ) : (
                <div className="divide-y border rounded-lg overflow-hidden">
                  {departments.map((dept) => (
                    <div key={dept.id} className="flex items-center justify-between p-4 hover:bg-secondary/20 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-sm">{dept.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[12px] text-muted-foreground font-mono mr-2">ID: {dept.id.slice(0, 8).toUpperCase()}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteDept(dept.id)}
                          disabled={deleteDeptMutation.isPending}
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column - Create new department */}
        <div>
          <Card className="sticky top-8">
            <CardHeader>
              <CardTitle className="text-lg">Add Department</CardTitle>
              <CardDescription>Register a new operation team in the platform.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateDept} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="deptName" className="text-xs font-semibold text-muted-foreground">
                    Department Name
                  </Label>
                  <Input
                    id="deptName"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    placeholder="e.g., IT Support, Facilities"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={createDeptMutation.isPending || !newDeptName.trim()}
                  className="w-full h-9 font-semibold text-sm flex items-center justify-center gap-1.5"
                >
                  {createDeptMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Create Department
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
