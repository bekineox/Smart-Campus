'use client';

import { fetchWithAuth, clearAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { SecurityInfo } from '@/lib/types/security';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { Loader2, User, Settings, Check, X } from 'lucide-react';

import { ProfileIssue } from './components/constants';
import { ProfileTab } from './components/ProfileTab';
import { SettingsTab } from './components/SettingsTab';

export default function StudentProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

  // Tab State
  const [activeTab, setActiveTab] = useState<'profile' | 'settings'>('profile');

  // Profile Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // Password Change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  // Fetch current profile details
  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile');
      if (!res.ok) throw new Error('Failed to fetch profile');
      const data = await res.json();
      setEditName(data.name || '');
      return data;
    },
  });

  // Fetch all issues to compute user stats & recent activity list
  const { data: issues, isLoading: isIssuesLoading } = useQuery<ProfileIssue[]>({
    queryKey: ['issues'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/issues');
      if (!res.ok) throw new Error('Failed to fetch issues');
      const { data } = await res.json();
      return data;
    },
  });

  // Fetch security info for settings tab
  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery<SecurityInfo>({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/security-info');
      if (!res.ok) throw new Error('Failed to fetch security info');
      return res.json();
    },
    enabled: activeTab === 'settings',
  });

  // Mutation to update profile details
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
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
    onSuccess: (data) => {
      queryClient.setQueryData(['profile'], data);
      setIsEditing(false);
      setSuccessMsg('Profile updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  // Mutation to change password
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
      setSuccessMsg('Password changed successfully! Please log in again.');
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

  // Mutation to log out of all devices
  const logoutAllDevicesMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/auth/logout-all-devices', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to revoke sessions');
      return res.json();
    },
    onSuccess: () => {
      setSuccessMsg('All active sessions signed out. Redirecting to login...');
      setTimeout(() => clearAuth(), 1500);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleCopyId = () => {
    if (profile?.id) {
      navigator.clipboard.writeText(profile.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      setErrorMsg('Name cannot be empty.');
      return;
    }
    updateProfileMutation.mutate({ name: editName.trim() });
  };

  const handleChangePassword = (e: React.FormEvent) => {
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

  // Computations
  const myIssues = issues?.filter((i) => i.authorId === profile?.id) || [];
  const reportsSubmitted = myIssues.length;
  const reportsResolved = myIssues.filter((i) => i.status === 'RESOLVED').length;
  const upvotesReceived = myIssues.reduce((sum, issue) => sum + (issue.upvotes?.length || 0), 0);
  const reputationPoints = (upvotesReceived * 10) + (reportsResolved * 50);
  const studentId = profile?.id ? `STU-${profile.id.slice(0, 8).toUpperCase()}` : 'STU-00000000';

  const isLoading = isProfileLoading || isIssuesLoading;

  return (
    <div className="min-h-screen bg-background pb-12">
      <Topbar title="Profile & Settings" subtitle="Manage your account profile, change password, and security preferences." />

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border border-border rounded-xl">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading profile details...</p>
          </div>
        ) : (
          <>
            {/* Feedback Alerts */}
            {successMsg && (
              <div className="p-4 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-xl text-[14px] font-semibold flex items-center gap-2">
                <Check className="w-4 h-4" /> {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-xl text-[14px] font-semibold flex items-center gap-2">
                <X className="w-4 h-4" /> {errorMsg}
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Button
                variant={activeTab === 'profile' ? 'default' : 'ghost'}
                onClick={() => setActiveTab('profile')}
                className="h-9 rounded-lg px-4 text-[13px] font-semibold flex items-center gap-2"
              >
                <User className="w-4 h-4" /> Profile & Contributions
              </Button>
              <Button
                variant={activeTab === 'settings' ? 'default' : 'ghost'}
                onClick={() => setActiveTab('settings')}
                className="h-9 rounded-lg px-4 text-[13px] font-semibold flex items-center gap-2"
              >
                <Settings className="w-4 h-4" /> Security & Account Settings
              </Button>
            </div>

            {activeTab === 'profile' ? (
              <ProfileTab
                profile={profile}
                isEditing={isEditing}
                editName={editName}
                updateProfileMutation={updateProfileMutation}
                handleSaveProfile={handleSaveProfile}
                setEditName={setEditName}
                setIsEditing={setIsEditing}
                studentId={studentId}
                handleCopyId={handleCopyId}
                copied={copied}
                reputationPoints={reputationPoints}
                reportsSubmitted={reportsSubmitted}
                reportsResolved={reportsResolved}
                upvotesReceived={upvotesReceived}
                myIssues={myIssues}
                router={router}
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
      </div>
    </div>
  );
}
