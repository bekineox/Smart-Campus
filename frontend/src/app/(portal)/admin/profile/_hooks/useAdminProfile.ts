'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearAuth, fetchWithAuth } from '@/lib/api';
import type { SecurityInfo } from '@/lib/types/security';
import {
  AdminProfile,
  AuditingLevel,
  AuditLog,
  SystemSettingsPayload,
} from '../_components/types';

export function useAdminProfile() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<
    'general' | 'security' | 'sessions'
  >('general');

  const [editName, setEditName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  /*
   * Profile (auth is handled by the admin layout's verifySession + fetchWithAuth)
   */
  const {
    data: profile,
    isLoading,
    isError,
  } = useQuery<AdminProfile>({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile');

      if (!response.ok) {
        if (response.status === 401) {
          router.replace('/login');
        }
        throw new Error('Failed to fetch profile');
      }

      return response.json();
    },
  });

  /*
   * Synchronize the profile name with the edit form.
   */
  useEffect(() => {
    if (profile) {
      setEditName(profile.name ?? '');
    }
  }, [profile]);

  /*
   * Update profile
   */
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      const response = await fetchWithAuth('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        throw new Error(
          error.message || 'Failed to update profile',
        );
      }

      return response.json();
    },

    onSuccess: (updatedProfile: AdminProfile) => {
      queryClient.setQueryData(['profile'], updatedProfile);

      setSuccessMsg('Profile updated successfully.');

      window.setTimeout(() => {
        setSuccessMsg('');
      }, 3000);
    },

    onError: (error: Error) => {
      setErrorMsg(error.message);

      window.setTimeout(() => {
        setErrorMsg('');
      }, 5000);
    },
  });

  /*
   * Change password
   */
  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(
        '/api/auth/change-password',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        },
      );

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        throw new Error(
          error.message || 'Failed to change password',
        );
      }

      return response.json();
    },

    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setSuccessMsg(
        'Password successfully changed. Please sign in again.',
      );

      window.setTimeout(() => {
        clearAuth();
      }, 2000);
    },

    onError: (error: Error) => {
      setErrorMsg(error.message);

      window.setTimeout(() => {
        setErrorMsg('');
      }, 5000);
    },
  });

  // Fetch security info
  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery<SecurityInfo>({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const response = await fetchWithAuth(
        '/api/auth/security-info',
      );

      if (!response.ok) {
        throw new Error('Failed to fetch security information');
      }

      return response.json();
    },
    enabled: activeTab === 'sessions',
  });

  /*
   * Sign out all devices
   */
  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(
        '/api/auth/logout-all-devices',
        {
          method: 'POST',
        },
      );

      if (!response.ok) {
        throw new Error('Failed to log out all devices');
      }

      return response.json();
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['securityInfo'],
      });

      setSuccessMsg(
        'All sessions have been invalidated. You will need to sign in again.',
      );

      window.setTimeout(() => {
        clearAuth();
      }, 2000);
    },

    onError: (error: Error) => {
      setErrorMsg(error.message);

      window.setTimeout(() => {
        setErrorMsg('');
      }, 5000);
    },
  });

  const { data: auditLogs = [] } = useQuery<AuditLog[]>({
    queryKey: ['auditLogs'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/audit-logs?take=8');
      if (!res.ok) throw new Error('Failed to fetch audit logs');
      return res.json();
    },
    enabled: activeTab === 'general',
  });

  const {
    data: systemSettings,
    isLoading: isSystemSettingsLoading,
    isFetching: isSystemSettingsFetching,
    refetch: refetchSystemSettings,
  } = useQuery<SystemSettingsPayload>({
    queryKey: ['admin-system-settings'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/admin/system-settings');
      if (!res.ok) throw new Error('Failed to fetch system settings');
      return res.json();
    },
    enabled: activeTab === 'general',
  });

  const updateSystemConfigMutation = useMutation({
    mutationFn: async (payload: {
      maintenanceMode?: boolean;
      maintenanceMessage?: string | null;
      auditingLevel?: AuditingLevel;
    }) => {
      const response = await fetchWithAuth('/api/admin/system-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || 'Failed to update system settings');
      }

      return response.json() as Promise<SystemSettingsPayload>;
    },
    onSuccess: (updated: SystemSettingsPayload) => {
      queryClient.setQueryData(['admin-system-settings'], updated);
      queryClient.invalidateQueries({ queryKey: ['auditLogs'] });
      setSuccessMsg('System settings updated successfully.');
      window.setTimeout(() => {
        setSuccessMsg('');
      }, 3000);
    },
    onError: (error: Error) => {
      setErrorMsg(error.message);
      window.setTimeout(() => {
        setErrorMsg('');
      }, 5000);
    },
  });

  /*
   * Handlers
   */
  const handleSaveProfile = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const name = editName.trim();

    if (!name) {
      setErrorMsg('Name cannot be empty.');
      return;
    }

    updateProfileMutation.mutate({ name });
  };

  const handlePasswordChange = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setErrorMsg('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg('Please fill in all password fields.');

      window.setTimeout(() => {
        setErrorMsg('');
      }, 5000);

      return;
    }

    /*
     * Keep this consistent with the staff profile security policy.
     */
    if (newPassword.length < 8) {
      setErrorMsg(
        'Password must be at least 8 characters long.',
      );

      window.setTimeout(() => {
        setErrorMsg('');
      }, 5000);

      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match.');

      window.setTimeout(() => {
        setErrorMsg('');
      }, 5000);

      return;
    }

    changePasswordMutation.mutate();
  };

  const adminId = profile?.id
    ? `ADM-${profile.id.slice(0, 8).toUpperCase()}`
    : 'ADM-00000000';

  return {
    // state
    activeTab,
    setActiveTab,
    editName,
    setEditName,
    errorMsg,
    successMsg,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,

    // queries/data
    profile,
    isLoading,
    isError,
    securityInfo,
    isSecurityLoading,
    auditLogs,
    systemSettings,
    isSystemSettingsLoading,
    isSystemSettingsFetching,
    adminId,

    // mutations status
    updateProfileMutationPending: updateProfileMutation.isPending,
    changePasswordMutationPending: changePasswordMutation.isPending,
    logoutAllPending: logoutAllMutation.isPending,
    systemSettingsSaving: updateSystemConfigMutation.isPending,

    // handlers
    handleSaveProfile,
    handlePasswordChange,
    onLogoutAll: () => logoutAllMutation.mutate(),
    onUpdateSystemConfig: (payload: {
      maintenanceMode?: boolean;
      maintenanceMessage?: string | null;
      auditingLevel?: AuditingLevel;
    }) => updateSystemConfigMutation.mutateAsync(payload),
    onRefreshSystemSettings: () => refetchSystemSettings(),
  };
}
