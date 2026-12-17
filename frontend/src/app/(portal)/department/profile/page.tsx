'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, Settings, User, X } from 'lucide-react';
import { fetchWithAuth, clearAuth } from '@/lib/api';
import type { SecurityInfo } from '@/lib/types/security';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import type { Profile } from './_components/constants';
import { ProfileTab } from './_components/ProfileTab';
import { SettingsTab } from './_components/SettingsTab';

export default function StaffProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'profile' | 'settings'>('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSpecialty, setEditSpecialty] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
  } = useQuery<Profile>({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile');
      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/login');
        }
        throw new Error('Failed to fetch profile');
      }
      const data = await res.json();
      setEditName(data.name || '');
      setEditSpecialty(data.specialty || '');
      return data;
    },
  });

  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery<SecurityInfo>({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/security-info');
      if (!res.ok) throw new Error('Failed to fetch security info');
      return res.json();
    },
    enabled: activeTab === 'settings',
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string; specialty: string | null }) => {
      const res = await fetchWithAuth('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update profile');
      }
      return res.json();
    },
    onSuccess: (updatedProfile: Profile) => {
      queryClient.setQueryData(['profile'], updatedProfile);
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff-members'] });
      queryClient.invalidateQueries({ queryKey: ['department-staff'] });
      setEditName(updatedProfile.name || '');
      setEditSpecialty(updatedProfile.specialty || '');
      setIsEditing(false);
      setSuccessMsg('Profile updated successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to change password');
      }
      return res.json();
    },
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg('Password changed successfully. Please log in again.');
      setTimeout(() => {
        setSuccessMsg('');
        clearAuth();
      }, 2000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const logoutAllDevicesMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/auth/logout-all-devices', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to revoke active sessions');
      return res.json();
    },
    onSuccess: () => {
      setSuccessMsg('All active sessions have been signed out. Redirecting to login...');
      setTimeout(() => clearAuth(), 1500);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleSaveProfile = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editName.trim()) {
      setErrorMsg('Name cannot be empty.');
      return;
    }
    updateProfileMutation.mutate({
      name: editName.trim(),
      specialty: editSpecialty.trim() || null,
    });
  };

  const handleChangePassword = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg('Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    changePasswordMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar
        title="Profile & Settings"
        subtitle="Manage your staff account details, password, and session security."
      />

      <PageContainer size="narrow">
        <PageHeader>
          <div>
            <PageHeaderHeading>Profile &amp; Settings</PageHeaderHeading>
            <PageHeaderDescription>
              Update your account details, password, and active login sessions.
            </PageHeaderDescription>
          </div>
        </PageHeader>

        {isProfileError || (!isProfileLoading && !profile) ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-16 text-center shadow-[inset_0_1px_0_var(--specular-edge)]">
            <X className="mb-3 h-8 w-8 text-destructive" />
            <h2 className="text-[15px] font-semibold text-foreground">Unable to load your profile</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Please refresh the page or sign in again.
            </p>
            <Button className="mt-4" size="sm" onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        ) : isProfileLoading ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card py-20 text-muted-foreground shadow-[inset_0_1px_0_var(--specular-edge)]">
            <Loader2 className="mb-3 h-7 w-7 animate-spin" />
            <p className="text-[13px] font-medium">Loading profile details...</p>
          </div>
        ) : (
          <>
            {successMsg && (
              <div className="flex items-center gap-2 rounded-lg border border-[var(--accent-signal)]/25 bg-[var(--accent-signal-soft)] px-4 py-3 text-[13px] font-medium text-[var(--color-status-open-fg)] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-sky-300">
                <Check className="h-4 w-4 shrink-0" />
                {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-[13px] font-medium text-destructive">
                <X className="h-4 w-4 shrink-0" />
                {errorMsg}
              </div>
            )}

            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Button
                variant={activeTab === 'profile' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('profile')}
                className="h-9 gap-2 text-[13px]"
              >
                <User className="h-4 w-4" />
                Account Details
              </Button>
              <Button
                variant={activeTab === 'settings' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('settings')}
                className="h-9 gap-2 text-[13px]"
              >
                <Settings className="h-4 w-4" />
                Security &amp; Password
              </Button>
            </div>

            {activeTab === 'profile' ? (
              <ProfileTab
                profile={profile}
                isEditing={isEditing}
                editName={editName}
                editSpecialty={editSpecialty}
                updateProfileMutation={updateProfileMutation}
                handleSaveProfile={handleSaveProfile}
                setEditName={setEditName}
                setEditSpecialty={setEditSpecialty}
                setIsEditing={setIsEditing}
              />
            ) : (
              <SettingsTab
                currentPassword={currentPassword}
                newPassword={newPassword}
                confirmPassword={confirmPassword}
                setCurrentPassword={setCurrentPassword}
                setNewPassword={setNewPassword}
                setConfirmPassword={setConfirmPassword}
                handleChangePassword={handleChangePassword}
                changePasswordMutation={changePasswordMutation}
                isSecurityLoading={isSecurityLoading}
                securityInfo={securityInfo}
                logoutAllDevicesMutation={logoutAllDevicesMutation}
              />
            )}
          </>
        )}
      </PageContainer>
    </div>
  );
}
