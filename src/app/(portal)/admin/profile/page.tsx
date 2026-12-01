'use client';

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
import { cn } from '@/lib/utils';
import { GeneralTab } from './_components/GeneralTab';
import { SecurityTab } from '@/features/users/components/profile/SecurityTab';
import { SessionsTab } from '@/features/users/components/profile/SessionsTab';
import { useAdminProfile } from './_hooks/useAdminProfile';

export default function AdminProfilePage() {
  const {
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

    updateProfileMutationPending,
    changePasswordMutationPending,
    logoutAllPending,
    systemSettingsSaving,

    handleSaveProfile,
    handlePasswordChange,
    onLogoutAll,
    onUpdateSystemConfig,
    onRefreshSystemSettings,
  } = useAdminProfile();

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
          <div className="mb-8 bg-[var(--surface-mint)]/80 text-[var(--color-status-open-fg)] border border-[var(--surface-mint-border)]/60 dark:bg-emerald-500/15 dark:text-[#7FE0C7] dark:border-emerald-500/30 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
            <Check className="w-4 h-4" />
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mb-8 bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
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
                  'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors whitespace-nowrap',
                  activeTab === 'general'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-[var(--surface-mint)]/45 hover:text-foreground',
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
                  'flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors whitespace-nowrap',
                  activeTab === 'security'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-[var(--surface-mint)]/45 hover:text-foreground',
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
                    : 'text-muted-foreground hover:bg-[var(--surface-mint)]/45 hover:text-foreground',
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
                isUpdating={updateProfileMutationPending}
                adminId={adminId}
                auditLogs={auditLogs}
                systemSettings={systemSettings}
                isSystemSettingsLoading={isSystemSettingsLoading}
                isSystemSettingsFetching={isSystemSettingsFetching}
                isSavingSystemSettings={systemSettingsSaving}
                onUpdateSystemConfig={onUpdateSystemConfig}
                onRefreshSystemSettings={onRefreshSystemSettings}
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
                isPending={changePasswordMutationPending}
              />
            )}

            {activeTab === 'sessions' && (
              <SessionsTab
                isSecurityLoading={isSecurityLoading}
                securityInfo={securityInfo}
                logoutAllPending={logoutAllPending}
                onLogoutAll={onLogoutAll}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
