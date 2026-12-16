'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Loader2, Globe, LogOut } from 'lucide-react';
import type { SecurityInfo } from '@/lib/types/security';
import { LoginHistoryEntry } from '@/lib/api';
import { parseUserAgent } from '@/lib/utils';

interface SessionsTabProps {
  isSecurityLoading: boolean;
  securityInfo?: SecurityInfo;
  logoutAllPending: boolean;
  onLogoutAll: () => void;
  title?: string;
  showSummaryStats?: boolean;
}

export const SessionsTab = ({
  isSecurityLoading,
  securityInfo,
  logoutAllPending,
  onLogoutAll,
  title = 'Active Sessions',
  showSummaryStats = false,
}: SessionsTabProps) => {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8 overflow-hidden rounded-lg border border-border/60 bg-card shadow-[inset_0_1px_0_var(--specular-edge)]">
        <div className="space-y-6 p-6 md:p-8">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              {title}
            </h3>
            <p className="mt-1 text-[14px] text-muted-foreground">
              Devices that have logged into your account. If you recognize a device, you do not need to do anything.
            </p>
          </div>

          {isSecurityLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-6">
              {showSummaryStats && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1 rounded-lg border border-border/60 bg-secondary/20 p-4">
                    <span className="block text-[12px] font-semibold text-muted-foreground">
                      Active Sessions
                    </span>
                    <span className="block text-2xl font-bold text-foreground">
                      {securityInfo?.activeSessions ?? 1} Device(s)
                    </span>
                  </div>
                  <div className="space-y-1 rounded-lg border border-border/60 bg-secondary/20 p-4">
                    <span className="block text-[12px] font-semibold text-muted-foreground">
                      Account Registered
                    </span>
                    <span className="block text-[14px] font-bold text-foreground">
                      {securityInfo?.accountCreated
                        ? new Date(securityInfo.accountCreated).toLocaleDateString()
                        : 'N/A'}
                    </span>
                  </div>
                </div>
              )}

              <div className="overflow-hidden rounded-lg border border-border/60">
                {(securityInfo?.loginHistory?.length ?? 0) > 0 ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/60 bg-muted/40">
                        <th className="p-3 text-left text-xs font-medium uppercase tracking-wider text-secondary-foreground">
                          Device
                        </th>
                        <th className="p-3 text-left text-xs font-medium uppercase tracking-wider text-secondary-foreground">
                          IP Address
                        </th>
                        <th className="p-3 text-right text-xs font-medium uppercase tracking-wider text-secondary-foreground">
                          Last Active
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {securityInfo!.loginHistory.map((entry: LoginHistoryEntry) => {
                        const date = new Date(entry.timestamp);
                        const timeStr =
                          date.toLocaleDateString() +
                          ' ' +
                          date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        const deviceStr = parseUserAgent(entry.userAgent);

                        return (
                          <tr key={entry.id} className="transition-colors hover:bg-[var(--surface-hover)]">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                                  <Globe className="h-4 w-4" />
                                </div>
                                <div>
                                  <p className="text-[14px] font-medium">{deviceStr}</p>
                                </div>
                              </div>
                            </td>
                            <td className="p-4 font-mono text-xs text-muted-foreground">
                              {entry.ipAddress || 'Unknown IP'}
                            </td>
                            <td className="whitespace-nowrap p-4 text-right text-[13px] text-muted-foreground">
                              {timeStr}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-[14px] text-muted-foreground">
                    No recent sessions recorded.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-rose-500/10 bg-rose-500/5 px-6 py-3 md:px-8">
          <p className="text-[13px] text-rose-600/80 dark:text-rose-400">
            Log out of all other active sessions.
          </p>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            disabled={logoutAllPending}
          >
            {logoutAllPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="mr-2 h-4 w-4" />
            )}
            Log out all
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Sign out of all devices?"
        description="This will revoke all active sessions across your browsers and devices. You will need to sign in again."
        confirmLabel="Log out all"
        isPending={logoutAllPending}
        onConfirm={() => {
          setConfirmOpen(false);
          onLogoutAll();
        }}
      />
    </div>
  );
};
