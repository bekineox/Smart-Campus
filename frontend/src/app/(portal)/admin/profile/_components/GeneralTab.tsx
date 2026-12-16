import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ShieldAlert, Activity, Shield, RefreshCw, AlertTriangle } from 'lucide-react';
import { SettingsCard } from '@/features/users/components/profile/SettingsCard';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  AdminProfile,
  AuditingLevel,
  AuditLog,
  SystemSettingsPayload,
} from './types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface GeneralTabProps {
  profile: AdminProfile;
  editName: string;
  setEditName: (name: string) => void;
  handleSaveProfile: (event: React.FormEvent<HTMLFormElement>) => void;
  isUpdating: boolean;
  adminId: string;
  auditLogs: AuditLog[];
  systemSettings?: SystemSettingsPayload;
  isSystemSettingsLoading: boolean;
  isSystemSettingsFetching: boolean;
  isSavingSystemSettings: boolean;
  onUpdateSystemConfig: (payload: {
    maintenanceMode?: boolean;
    maintenanceMessage?: string | null;
    auditingLevel?: AuditingLevel;
  }) => Promise<unknown>;
  onRefreshSystemSettings: () => void;
}

export const GeneralTab = ({
  profile,
  editName,
  setEditName,
  handleSaveProfile,
  isUpdating,
  adminId,
  auditLogs,
  systemSettings,
  isSystemSettingsLoading,
  isSystemSettingsFetching,
  isSavingSystemSettings,
  onUpdateSystemConfig,
  onRefreshSystemSettings,
}: GeneralTabProps) => {
  const savedConfig = systemSettings?.config;
  const diagnostics = systemSettings?.diagnostics;

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [auditingLevel, setAuditingLevel] = useState<AuditingLevel>('NORMAL');
  const [confirmMaintenanceOpen, setConfirmMaintenanceOpen] = useState(false);

  useEffect(() => {
    if (!savedConfig) return;
    setMaintenanceMode(savedConfig.maintenanceMode);
    setMaintenanceMessage(savedConfig.maintenanceMessage ?? '');
    setAuditingLevel(savedConfig.auditingLevel);
  }, [
    savedConfig?.maintenanceMode,
    savedConfig?.maintenanceMessage,
    savedConfig?.auditingLevel,
  ]);

  const hasConfigChanges =
    Boolean(savedConfig) &&
    (maintenanceMode !== savedConfig!.maintenanceMode ||
      (maintenanceMessage.trim() || '') !== (savedConfig!.maintenanceMessage || '') ||
      auditingLevel !== savedConfig!.auditingLevel);

  const persistSystemConfig = async () => {
    await onUpdateSystemConfig({
      maintenanceMode,
      maintenanceMessage: maintenanceMessage.trim() || null,
      auditingLevel,
    });
  };

  const handleSaveSystemConfig = async () => {
    if (maintenanceMode && !savedConfig?.maintenanceMode) {
      setConfirmMaintenanceOpen(true);
      return;
    }
    await persistSystemConfig();
  };
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <SettingsCard
        title="Display Name"
        description="This is your official name on the Smart Campus platform."
        onSubmit={handleSaveProfile}
        footer={
          <Button type="submit" size="sm" disabled={isUpdating}>
            {isUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save
          </Button>
        }
      >
        <div className="max-w-md">
          <Input
            id="name"
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
          />
        </div>
      </SettingsCard>

      {/* Email */}
      <div className="border border-border rounded-lg overflow-hidden shadow-[inset_0_1px_0_var(--specular-edge)] bg-card mb-8">
        <div className="p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Email Address
            </h3>
            <p className="text-[14px] text-muted-foreground mt-1">
              The primary email associated with your account.
            </p>
          </div>
          <div className="max-w-md">
            <Input
              id="email"
              value={profile.email || ''}
              disabled
              className="bg-secondary/50 text-muted-foreground cursor-not-allowed"
            />
          </div>
        </div>
        <div className="px-6 md:px-8 py-3 bg-secondary/40 border-t border-border">
          <p className="text-[13px] text-muted-foreground">
            To change your email, contact IT Support.
          </p>
        </div>
      </div>

      {/* Account Overview */}
      <div className="border border-border rounded-lg overflow-hidden shadow-[inset_0_1px_0_var(--specular-edge)] bg-card mb-8">
        <div className="p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Account Overview
            </h3>
            <p className="text-[14px] text-muted-foreground mt-1">
              Read-only details about your administrator profile.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
            {/* Avatar */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Avatar
              </p>
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg shadow-sm">
                {profile.name?.charAt(0).toUpperCase() || 'A'}
              </div>
            </div>

            {/* Role */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Role
              </p>
              <div className="flex items-center gap-1.5 text-[13px] font-medium">
                <ShieldAlert className="w-4 h-4 text-primary" />
                System Administrator
              </div>
            </div>

            {/* Admin ID */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Admin ID
              </p>
              <p className="text-[14px] font-mono font-medium">{adminId}</p>
            </div>

            {/* Status */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Status
              </p>
              <div className="flex items-center gap-2 text-[14px] font-medium text-emerald-700 dark:text-emerald-400">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Active
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Settings cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold text-foreground">
                    System Mode Configurations
                  </CardTitle>
                  <CardDescription>
                    Live operational controls for reporting intake and audit logging.
                  </CardDescription>
                </div>
                <span
                  className={
                    savedConfig?.maintenanceMode
                      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                      : 'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-muted/40 text-[var(--color-status-open-fg)] border border-border dark:bg-emerald-500/15 dark:text-sky-300 dark:border-emerald-500/30'
                  }
                >
                  {savedConfig?.maintenanceMode ? 'Maintenance' : 'Online'}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs text-muted-foreground">
              {isSystemSettingsLoading && !savedConfig ? (
                <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading system configuration...
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-3 border-b pb-4 border-border/50">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-semibold text-foreground text-sm">
                          System Maintenance State
                        </h4>
                        <p className="mt-1">
                          Pause new student issue submissions during scheduled maintenance windows.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={maintenanceMode}
                        aria-label="Toggle system maintenance mode"
                        disabled={isSavingSystemSettings}
                        onClick={() => setMaintenanceMode((prev) => !prev)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                          maintenanceMode
                            ? 'bg-amber-500 border-amber-600'
                            : 'bg-secondary border-border'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {maintenanceMode && (
                      <div className="space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                        <label
                          htmlFor="maintenance-message"
                          className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-200"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Maintenance Notice Shown to Reporters
                        </label>
                        <Input
                          id="maintenance-message"
                          value={maintenanceMessage}
                          onChange={(e) => setMaintenanceMessage(e.target.value)}
                          maxLength={240}
                          placeholder="Issue reporting is temporarily paused for scheduled system maintenance."
                          className="bg-background text-xs"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <div>
                      <h4 className="font-semibold text-foreground text-sm">
                        Auditing Level
                      </h4>
                      <p className="mt-1">
                        Controls which events and request details are written to the audit log.
                      </p>
                    </div>
                    <select
                      aria-label="Auditing level"
                      value={auditingLevel}
                      disabled={isSavingSystemSettings}
                      onChange={(e) => setAuditingLevel(e.target.value as AuditingLevel)}
                      className="h-9 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground"
                    >
                      <option value="MINIMAL">Minimal (Security &amp; Admin Only)</option>
                      <option value="NORMAL">Normal (All Mutations)</option>
                      <option value="VERBOSE">Verbose (+ Request Metadata)</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-3">
                    <span className="text-[11px] text-muted-foreground">
                      {savedConfig?.updatedAt
                        ? `Last updated ${new Date(savedConfig.updatedAt).toLocaleString()}${
                            savedConfig.updatedBy ? ` by ${savedConfig.updatedBy}` : ''
                          }`
                        : 'Using default platform policy'}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      disabled={!hasConfigChanges || isSavingSystemSettings}
                      onClick={handleSaveSystemConfig}
                    >
                      {isSavingSystemSettings && (
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      )}
                      Save Configuration
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-primary" /> Live System Diagnostics
                  </CardTitle>
                  <CardDescription>
                    Real-time health telemetry for database, sessions, and security secrets.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSystemSettingsFetching}
                  onClick={onRefreshSystemSettings}
                  className="h-8 gap-1.5 text-xs"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isSystemSettingsFetching ? 'animate-spin' : ''}`}
                  />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-secondary/45 rounded-lg border border-border/70">
                  <h4 className="font-semibold text-foreground mb-1">Database Latency &amp; Health</h4>
                  <p>
                    Status:{' '}
                    <strong
                      className={
                        diagnostics?.dbStatus === 'Healthy'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-destructive'
                      }
                    >
                      {diagnostics?.dbStatus ?? 'Checking...'}
                    </strong>
                    {diagnostics?.dbLatencyMs !== null && diagnostics?.dbLatencyMs !== undefined && (
                      <span> ({diagnostics.dbLatencyMs}ms round-trip)</span>
                    )}
                  </p>
                </div>

                <div className="p-3 bg-secondary/45 rounded-lg border border-border/70">
                  <h4 className="font-semibold text-foreground mb-1">Active Platform Footprint</h4>
                  <p>
                    <strong className="text-foreground">
                      {diagnostics ? diagnostics.activeSessions : '—'}
                    </strong>{' '}
                    active sessions ·{' '}
                    <strong className="text-foreground">
                      {diagnostics ? diagnostics.activeUsers : '—'}
                    </strong>{' '}
                    active users
                  </p>
                </div>
              </div>

              <div className="p-3 bg-secondary/45 rounded-lg border border-border/70 space-y-2">
                <h4 className="font-semibold text-foreground">API Security &amp; Runtime Scope</h4>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'JWT Signing', ok: diagnostics?.jwtConfigured },
                    { label: 'Refresh Tokens', ok: diagnostics?.refreshSecretConfigured },
                    { label: 'Cron Secret', ok: diagnostics?.cronConfigured },
                    { label: 'Media Upload', ok: diagnostics?.cloudinaryConfigured },
                  ].map((item) => (
                    <span
                      key={item.label}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        item.ok
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : 'bg-secondary text-muted-foreground border-border'
                      }`}
                    >
                      {item.label}: {diagnostics ? (item.ok ? 'Enforced' : 'Not set') : 'Checking'}
                    </span>
                  ))}
                </div>
                {diagnostics?.checkedAt && (
                  <p className="text-[11px] text-muted-foreground">
                    Checked at {new Date(diagnostics.checkedAt).toLocaleTimeString()}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <ConfirmDialog
            open={confirmMaintenanceOpen}
            onOpenChange={setConfirmMaintenanceOpen}
            title="Enable System Maintenance Mode?"
            description="New issue reporting from students will be paused until maintenance mode is turned off. Admin and staff operations continue normally."
            confirmLabel="Enable Maintenance Mode"
            variant="destructive"
            onConfirm={persistSystemConfig}
          />
        </div>

        <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-1.5">
                  <Activity className="w-4.5 h-4.5 text-primary" /> Recent Audit Logs
                </CardTitle>
                <CardDescription>Recent administrative changes recorded by the platform.</CardDescription>
              </CardHeader>
              <CardContent>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No audit events recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="rounded-lg border border-border/70 bg-secondary/25 p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-bold text-foreground">{log.action}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {log.targetType}{log.targetId ? ` · ${log.targetId.slice(0, 8)}` : ''}
                            </p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              by {log.actor?.name || log.actor?.email || 'Unknown admin'}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">
                            {new Date(log.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
};
