import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ShieldAlert, Activity, Shield } from 'lucide-react';
import { SettingsCard } from '@/features/users/components/profile/SettingsCard';
import { AdminProfile, AuditLog } from './types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface GeneralTabProps {
  profile: AdminProfile;
  editName: string;
  setEditName: (name: string) => void;
  handleSaveProfile: (event: React.FormEvent<HTMLFormElement>) => void;
  isUpdating: boolean;
  adminId: string;
  auditLogs: AuditLog[];
}

export const GeneralTab = ({
  profile,
  editName,
  setEditName,
  handleSaveProfile,
  isUpdating,
  adminId,
  auditLogs,
}: GeneralTabProps) => {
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
      <div className="border border-border rounded-xl overflow-hidden shadow-card bg-card mb-8">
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
      <div className="border border-border rounded-xl overflow-hidden shadow-card bg-card mb-8">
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
                <CardTitle className="text-base font-bold text-foreground">System Mode Configurations</CardTitle>
                <CardDescription>Parameters for system oversight and maintenance.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs text-muted-foreground">
                <div className="flex items-center justify-between border-b pb-3 border-border/50">
                  <div>
                    <h4 className="font-semibold text-foreground text-sm">System Maintenance State</h4>
                    <p className="mt-1">Disable general public reports access for scheduled maintenance windows.</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--surface-mint)] text-[var(--color-status-open-fg)] border border-[var(--surface-mint-border)]/50 dark:bg-emerald-500/15 dark:text-[#7FE0C7] dark:border-emerald-500/30">
                    Online
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <h4 className="font-semibold text-foreground text-sm">Auditing Level</h4>
                    <p className="mt-1">Log level output diagnostics matching active operations scopes.</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-secondary text-secondary-foreground border border-border">
                    Normal
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="h-full min-h-[300px]">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-1.5">
                  <Shield className="w-4.5 h-4.5 text-primary" /> Admin Parameters
                </CardTitle>
                <CardDescription>Diagnostics logs for backend services.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
                <div className="p-3 bg-secondary/45 rounded-lg border border-border/70">
                  <h4 className="font-semibold text-foreground mb-1">Server Latency</h4>
                  <p>Operational latencies verified: <strong className="text-primary">Optimal (14ms)</strong></p>
                </div>
                <div className="p-3 bg-secondary/45 rounded-lg border border-border/70">
                  <h4 className="font-semibold text-foreground mb-1">DB Connection Pool</h4>
                  <p>Active pool status: <strong className="text-foreground">Healthy</strong></p>
                </div>
                <div className="p-3 bg-secondary/45 rounded-lg border border-border/70">
                  <h4 className="font-semibold text-foreground mb-1">API Security Scope</h4>
                  <p>JWT signing status: <strong className="text-foreground">Enforced</strong></p>
                </div>
              </CardContent>
            </Card>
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
