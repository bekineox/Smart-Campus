'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  Check,
  X,
  Key,
  Monitor,
  User,
} from 'lucide-react';
import { clearAuth, fetchWithAuth } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { SecurityInfo } from '@/lib/types/security';
import { AdminProfile, AuditLog } from './_components/types';
import { GeneralTab } from './_components/GeneralTab';
import { SecurityTab } from '@/features/users/components/profile/SecurityTab';
import { SessionsTab } from '@/features/users/components/profile/SessionsTab';

export default function AdminProfilePage() {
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
   * Authentication guard.
   *
   * fetchWithAuth is responsible for attaching authentication
   * credentials, so the component does not need to keep the
   * token in React state.
   */
  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      router.replace('/login');
    }
  }, [router]);

  /*
   * Profile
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Topbar
          title="Settings"
          subtitle="Manage your account settings and preferences"
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />

            <p className="text-[14px] font-medium">
              Loading settings...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="min-h-screen bg-background">
        <Topbar
          title="Settings"
          subtitle="Manage your account settings and preferences"
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <X className="w-8 h-8 text-destructive mb-3" />

            <h2 className="text-lg font-semibold text-foreground">
              Unable to load settings
            </h2>

            <p className="text-sm text-muted-foreground mt-1">
              Please refresh the page or sign in again.
            </p>

            <Button
              className="mt-5"
              onClick={() => window.location.reload()}
            >
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Topbar
        title="Settings"
        subtitle="Manage your account settings and preferences"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Notifications */}
        {successMsg && (
          <div className="mb-8 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
            <Check className="w-4 h-4" />
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mb-8 bg-rose-500/10 text-rose-600 border border-rose-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
            <X className="w-4 h-4" />
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col md:flex-row gap-10">
          {/* Navigation */}
          <aside className="w-full md:w-64 shrink-0">
            <nav className="flex md:flex-col gap-1 overflow-x-auto pb-4 md:pb-0">
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-md transition-colors whitespace-nowrap',
                  activeTab === 'general'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground',
                )}
                aria-label="General Settings"
              >
                <User className="w-4 h-4" />
                General
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-md transition-colors whitespace-nowrap',
                  activeTab === 'security'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground',
                )}
                aria-label="Security Settings"
              >
                <Key className="w-4 h-4" />
                Security
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('sessions')}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-md transition-colors whitespace-nowrap',
                  activeTab === 'sessions'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground',
                )}
                aria-label="Active Sessions"
              >
                <Monitor className="w-4 h-4" />
                Active Sessions
              </button>
            </nav>
          </aside>

          {/* Content */}
          <main className="flex-1 max-w-3xl min-w-0">
            {activeTab === 'general' && (
              <GeneralTab
                profile={profile}
                editName={editName}
                setEditName={setEditName}
                handleSaveProfile={handleSaveProfile}
                isUpdating={updateProfileMutation.isPending}
                adminId={adminId}
                auditLogs={auditLogs}
              />
            )}

            {activeTab === 'security' && (
              <SecurityTab
                currentPassword={currentPassword}
                setCurrentPassword={setCurrentPassword}
                newPassword={newPassword}
                setNewPassword={setNewPassword}
                confirmPassword={confirmPassword}
                setConfirmPassword={setConfirmPassword}
                handlePasswordChange={handlePasswordChange}
                isPending={changePasswordMutation.isPending}
              />
            )}

            {activeTab === 'sessions' && (
              <SessionsTab
                isSecurityLoading={isSecurityLoading}
                securityInfo={securityInfo}
                logoutAllPending={logoutAllMutation.isPending}
                onLogoutAll={() => logoutAllMutation.mutate()}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
