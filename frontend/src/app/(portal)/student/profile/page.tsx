'use client';

import { fetchWithAuth, clearAuth } from '@/lib/api';
import { fetchAllIssues } from '@/features/issues/utils/fetch-issues';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { SecurityInfo } from '@/lib/types/security';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import PageTopbar from '@/components/layout/page-topbar';
import { Button } from '@/components/ui/button';
import { Loader2, User, Check, X, Key, Monitor, Bell } from 'lucide-react';
import { cn } from '@/lib/utils';

import { ProfileIssue, computeStudentProfileStats } from './_components/constants';
import { GeneralTab } from './_components/GeneralTab';
import { SecurityTab } from '@/features/users/components/profile/SecurityTab';
import { SessionsTab } from '@/features/users/components/profile/SessionsTab';
import { NotificationPreferencesCard } from '@/features/notifications/components/NotificationPreferencesCard';
import type { NotificationPreferences } from '@/shared';

export default function StudentProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Tab State
  const [activeTab, setActiveTab] = useState<'general' | 'notifications' | 'security' | 'sessions'>('general');

  // Notifications
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Password Change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Fetch current profile details
  const { data: profile, isLoading: isProfileLoading, isError } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile');
      if (!res.ok) {
        if (res.status === 401) {
          router.push('/login');
        }
        throw new Error('Failed to fetch profile');
      }
      return res.json();
    },
  });

  // Fetch all issues reported by the current student to compute accurate stats & recent activity
  const { data: issues, isLoading: isIssuesLoading } = useQuery<ProfileIssue[]>({
    queryKey: ['issues', 'mine'],
    queryFn: () => fetchAllIssues<ProfileIssue>({ scope: 'mine', limit: 100 }),
  });

  // Share dashboard impact summary so Campus Impact Score matches Dashboard & Leaderboard
  const { data: dashboardOverview } = useQuery<{
    stats?: { votesContributed?: number };
    impactSummary?: {
      impactScore?: number;
      rank?: number | null;
      studentsHelped?: number;
      badges?: Array<{ earned?: boolean }>;
    };
  }>({
    queryKey: ['student-dashboard'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/dashboard/student');
      if (!res.ok) return {};
      return res.json();
    },
  });

  // Fetch security info for sessions tab
  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery<SecurityInfo>({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/security-info');
      if (!res.ok) throw new Error('Failed to fetch security info');
      return res.json();
    },
    enabled: activeTab === 'sessions',
  });

  // Mutation to update profile details, saved campus zones, or notification preferences
  const updateProfileMutation = useMutation({
    mutationFn: async (data: {
      name?: string;
      savedZones?: string[];
      notificationPreferences?: Partial<NotificationPreferences>;
    }) => {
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
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['profile'], data);
      if (variables.savedZones !== undefined) {
        queryClient.invalidateQueries({ queryKey: ['student-building-watch'] });
        setSuccessMsg('Saved campus buildings updated!');
      } else if (variables.notificationPreferences !== undefined) {
        setSuccessMsg('Notification preferences updated!');
      } else {
        setSuccessMsg('Profile updated successfully!');
      }
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const hasPassword = profile?.hasPassword !== false;

  // Mutation to change or set initial password (for Google OAuth students)
  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          hasPassword ? { currentPassword, newPassword } : { newPassword }
        ),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update password');
      }
      return res.json();
    },
    onSuccess: (data: { mode?: string }) => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setSuccessMsg(
        data?.mode === 'set'
          ? 'Password set successfully! You can now sign in with email or Google. Redirecting...'
          : 'Password changed successfully! Please log in again.'
      );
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
      queryClient.invalidateQueries({
        queryKey: ['securityInfo'],
      });
      setSuccessMsg('All active sessions signed out. Redirecting to login...');
      setTimeout(() => clearAuth(), 1500);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleSaveProfile = (e: React.FormEvent, name: string) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Name cannot be empty.');
      return;
    }
    updateProfileMutation.mutate({ name: name.trim() });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if ((hasPassword && !currentPassword) || !newPassword || !confirmPassword) {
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
  const votesGiven = dashboardOverview?.stats?.votesContributed ?? 0;
  const dashboardImpactScore = dashboardOverview?.impactSummary?.impactScore;
  const {
    reportsSubmitted,
    reportsResolved,
    upvotesReceived,
    reputationPoints,
  } = computeStudentProfileStats(myIssues, {
    votesGiven,
    impactScoreOverride: dashboardImpactScore,
  });
  const impactRank = dashboardOverview?.impactSummary?.rank ?? null;
  const badgesList = dashboardOverview?.impactSummary?.badges;
  const earnedBadgesCount = badgesList
    ? badgesList.filter((b) => b.earned).length
    : undefined;
  const totalBadgesCount = badgesList ? badgesList.length : undefined;
  const campusStudentId =
    (profile as { studentId?: string | null } | undefined)?.studentId ?? null;
  const accountId = profile?.id;

  const isLoading = isProfileLoading || isIssuesLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <PageTopbar
          title="Settings"
          subtitle="Manage your account profile, change password, and security preferences."
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading profile details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="min-h-screen bg-background">
        <PageTopbar
          title="Settings"
          subtitle="Manage your account profile, change password, and security preferences."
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
    <div className="min-h-screen bg-background pb-12">
      <PageTopbar title="Settings" subtitle="Manage your account profile, change password, and security preferences." />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Feedback Alerts */}
        {successMsg && (
          <div className="mb-8 p-4 bg-[var(--color-status-resolved)] text-[var(--color-status-resolved-fg)] border border-emerald-600/20 dark:bg-emerald-500/15 dark:text-sky-300 dark:border-emerald-500/30 rounded-lg text-sm font-medium flex items-center gap-2">
            <Check className="w-4 h-4" /> {successMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-8 p-4 bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20 rounded-lg text-sm font-medium flex items-center gap-2">
            <X className="w-4 h-4" /> {errorMsg}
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
                    'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors whitespace-nowrap',
                    activeTab === 'general'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                  )}
                  aria-label="General Settings"
                >
                  <User className="w-4 h-4" />
                  General
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('notifications')}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors whitespace-nowrap',
                    activeTab === 'notifications'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                  )}
                  aria-label="Notification Settings"
                >
                  <Bell className="w-4 h-4" />
                  Notifications
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('security')}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors whitespace-nowrap',
                    activeTab === 'security'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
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
                    'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors whitespace-nowrap',
                    activeTab === 'sessions'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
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
                 handleSaveProfile={handleSaveProfile}
                 onSaveZones={(savedZones) =>
                   updateProfileMutation.mutate({ savedZones })
                 }
                 isUpdating={updateProfileMutation.isPending}
                 studentId={campusStudentId}
                accountId={accountId}
                 reputationPoints={reputationPoints}
                 rank={impactRank}
                 earnedBadgesCount={earnedBadgesCount}
                 totalBadgesCount={totalBadgesCount}
                 reportsSubmitted={reportsSubmitted}
                 reportsResolved={reportsResolved}
                 upvotesReceived={upvotesReceived}
                 myIssues={myIssues}
                 router={router}
               />
             )}

             {activeTab === 'notifications' && (
               <NotificationPreferencesCard
                 initialPreferences={profile?.notificationPreferences}
                 isSaving={updateProfileMutation.isPending}
                 onSave={(notificationPreferences) =>
                   updateProfileMutation.mutate({ notificationPreferences })
                 }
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
                 handlePasswordChange={handleChangePassword}
                 isPending={changePasswordMutation.isPending}
                 hasPassword={hasPassword}
                 description={
                   hasPassword
                     ? 'Ensure your account remains secure by updating your password periodically.'
                     : undefined
                 }
               />
             )}

             {activeTab === 'sessions' && (
               <SessionsTab
                 isSecurityLoading={isSecurityLoading}
                 securityInfo={securityInfo}
                 logoutAllPending={logoutAllDevicesMutation.isPending}
                 onLogoutAll={() => logoutAllDevicesMutation.mutate()}
                 title="Active Sessions & Security"
                 showSummaryStats
               />
             )}
           </main>
        </div>
      </div>
    </div>
  );
}
