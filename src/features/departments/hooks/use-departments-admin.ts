'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';

export type Department = {
  id: string;
  name: string;
  isOperational: boolean;
};

export function useDepartmentsAdmin() {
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
      return allDepts.filter((dept: Department) => dept.isOperational);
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
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      setNewDeptName('');
      setSuccessMsg('Department created successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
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
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments-list'] });
      setSuccessMsg('Department deleted successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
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

  return {
    token,
    departments,
    isLoading,
    newDeptName,
    setNewDeptName,
    successMsg,
    errorMsg,
    handleCreateDept,
    handleDeleteDept,
    isCreating: createDeptMutation.isPending,
    isDeleting: deleteDeptMutation.isPending,
  };
}
