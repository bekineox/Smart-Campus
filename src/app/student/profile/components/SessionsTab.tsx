import React from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Globe, LogOut } from 'lucide-react';
import type { SecurityInfo } from '@/lib/types/security';
import { LoginHistoryEntry } from '@/lib/api';

interface SessionsTabProps {
  isSecurityLoading: boolean;
  securityInfo?: SecurityInfo;
  logoutAllPending: boolean;
  onLogoutAll: () => void;
}

export const SessionsTab = ({
  isSecurityLoading,
  securityInfo,
  logoutAllPending,
  onLogoutAll,
}: SessionsTabProps) => {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="border border-border/60 rounded-xl overflow-hidden shadow-sm bg-card mb-8">
        <div className="p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Active Sessions & Security
            </h3>
            <p className="text-[14px] text-muted-foreground mt-1">
              Devices that have logged into your account. If you recognize a device, you do not need to do anything.
            </p>
          </div>

          {isSecurityLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-border/60 bg-secondary/20 space-y-1">
                  <span className="text-[12px] font-semibold text-muted-foreground block">Active Sessions</span>
                  <span className="text-2xl font-bold text-foreground block">{securityInfo?.activeSessions ?? 1} Device(s)</span>
                </div>
                <div className="p-4 rounded-xl border border-border/60 bg-secondary/20 space-y-1">
                  <span className="text-[12px] font-semibold text-muted-foreground block">Account Registered</span>
                  <span className="text-[14px] font-bold text-foreground block">
                    {securityInfo?.accountCreated ? new Date(securityInfo.accountCreated).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>

              <div className="border border-border/60 rounded-lg overflow-hidden">
                {(securityInfo?.loginHistory?.length ?? 0) > 0 ? (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-secondary/40 border-b border-border/60">
                        <th className="text-left p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">
                          Device
                        </th>
                        <th className="text-left p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">
                          IP Address
                        </th>
                        <th className="text-right p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">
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
                        const deviceStr = entry.userAgent
                          ? entry.userAgent.includes('Windows')
                            ? 'Windows'
                            : entry.userAgent.includes('Mac')
                            ? 'macOS'
                            : entry.userAgent.includes('Linux')
                            ? 'Linux'
                            : entry.userAgent.includes('Android')
                            ? 'Android'
                            : entry.userAgent.includes('iPhone')
                            ? 'iPhone'
                            : 'Unknown Device'
                          : 'Unknown Device';

                        return (
                          <tr key={entry.id} className="hover:bg-secondary/20 transition-colors">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                  <Globe className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="font-medium text-[14px]">{deviceStr}</p>
                                </div>
                              </div>
                            </td>
                            <td className="p-4 font-mono text-xs text-muted-foreground">
                              {entry.ipAddress || 'Unknown IP'}
                            </td>
                            <td className="p-4 text-right text-[13px] text-muted-foreground whitespace-nowrap">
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

        <div className="px-6 md:px-8 py-3 bg-rose-500/5 border-t border-rose-500/10 flex items-center justify-between gap-4">
          <p className="text-[13px] text-rose-600/80">
            Log out of all other active sessions.
          </p>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={onLogoutAll}
            disabled={logoutAllPending}
          >
            {logoutAllPending ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <LogOut className="w-4 h-4 mr-2" />
            )}
            Log out all
          </Button>
        </div>
      </div>
    </div>
  );
};
