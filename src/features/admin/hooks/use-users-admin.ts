import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { User, Department } from '../types/users';

export function useUsersAdmin() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<User['role']>('STUDENT');
  const [editDeptId, setEditDeptId] = useState<string>('');
  const [editIsManager, setEditIsManager] = useState<boolean>(false);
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

  const { data: users = [], isLoading: isUsersLoading } = useQuery<User[]>({
    queryKey: ['admin-users-list'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json();
    },
    enabled: !!token,
  });

  const { data: departments = [], isLoading: isDeptsLoading } = useQuery<Department[]>({
    queryKey: ['admin-depts-dropdown'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/departments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch departments');
      const allDepts: Department[] = await res.json();
      return allDepts.filter((dept) => dept.isOperational);
    },
    enabled: !!token,
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, role, departmentId, isManager }: { userId: string; role: string; departmentId: string | null; isManager: boolean }) => {
      const res = await fetchWithAuth(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role, departmentId, isManager }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update user scope');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
      setEditingUserId(null);
      setSuccessMsg('User scope updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message || 'Failed to update user');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const startEditing = (user: User) => {
    setEditingUserId(user.id);
    setEditRole(user.role);
    setEditDeptId(user.departmentId || '');
    setEditIsManager(user.isManager || false);
  };

  const handleSave = (userId: string) => {
    updateUserMutation.mutate({
      userId,
      role: editRole,
      departmentId: editRole === 'STAFF' && editDeptId ? editDeptId : null,
      isManager: editRole === 'STAFF' ? editIsManager : false,
    });
  };

  const cancelEditing = () => setEditingUserId(null);

  const isLoading = isUsersLoading || isDeptsLoading;

  return {
    token,
    users,
    departments,
    isLoading,
    successMsg,
    errorMsg,
    editingUserId,
    editRole,
    setEditRole,
    editDeptId,
    setEditDeptId,
    editIsManager,
    setEditIsManager,
    startEditing,
    handleSave,
    cancelEditing,
    isUpdating: updateUserMutation.isPending,
    updatingVariables: updateUserMutation.variables,
  };
}
