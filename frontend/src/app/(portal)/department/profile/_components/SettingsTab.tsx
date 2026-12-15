import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Key, LogOut, Monitor, Loader2 } from 'lucide-react';
import { UseMutationResult } from '@tanstack/react-query';
import type { SecurityInfo } from '@/lib/types/security';
import { LoginHistoryEntry } from '@/lib/api';

interface SettingsTabProps {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  setCurrentPassword: (pw: string) => void;
  setNewPassword: (pw: string) => void;
  setConfirmPassword: (pw: string) => void;
  handleChangePassword: (e: React.FormEvent<HTMLFormElement>) => void;
  changePasswordMutation: UseMutationResult<unknown, Error, void, unknown>;
  isSecurityLoading: boolean;
  securityInfo: SecurityInfo | undefined;
  logoutAllDevicesMutation: UseMutationResult<unknown, Error, void, unknown>;
}

export function SettingsTab({
  currentPassword,
  newPassword,
  confirmPassword,
  setCurrentPassword,
  setNewPassword,
  setConfirmPassword,
  handleChangePassword,
  changePasswordMutation,
  isSecurityLoading,
  securityInfo,
  logoutAllDevicesMutation,
}: SettingsTabProps) {
  return (
    <div className="space-y-6">
      {/* Change Password Card */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            <CardTitle className="text-lg font-bold">Change Password</CardTitle>
          </div>
          <CardDescription className="text-[13px] text-muted-foreground">
            Ensure your account remains secure by updating your password periodically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <div className="space-y-1.5">
              <Label htmlFor="currentPassword" className="text-[13px] font-semibold text-muted-foreground">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-10 text-[14px]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="newPassword" className="text-[13px] font-semibold text-muted-foreground">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="h-10 text-[14px]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-[13px] font-semibold text-muted-foreground">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-10 text-[14px]"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={changePasswordMutation.isPending}
              className="h-10 px-5 text-[13px] font-semibold mt-2"
            >
              {changePasswordMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Updating Password...
                </>
              ) : (
                'Update Password'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Security Overview & Active Sessions */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <CardTitle className="text-lg font-bold">Active Sessions & Security</CardTitle>
          </div>
          <CardDescription className="text-[13px] text-muted-foreground">
            Review devices currently logged into your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {isSecurityLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground py-4 text-[13px]">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading session details...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/45 space-y-1">
                  <span className="text-[12px] font-semibold text-muted-foreground block">Active Sessions</span>
                  <span className="text-2xl font-bold text-foreground block">{securityInfo?.activeSessions ?? 1} Device(s)</span>
                </div>
                <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-1">
                  <span className="text-[12px] font-semibold text-muted-foreground block">Account Registered</span>
                  <span className="text-[14px] font-bold text-foreground block">
                    {securityInfo?.accountCreated ? new Date(securityInfo.accountCreated).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>

              {securityInfo?.loginHistory && securityInfo.loginHistory.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-[13px] font-semibold text-foreground">Recent Login Activity</h4>
                  <div className="space-y-2">
                    {securityInfo.loginHistory.map((history: LoginHistoryEntry) => (
                      <div key={history.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card text-[13px]">
                        <div className="flex items-center gap-3">
                          <Monitor className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <span className="font-medium text-foreground block">{history.ipAddress || 'Unknown IP'}</span>
                            <span className="text-[11px] text-muted-foreground block truncate max-w-xs">{history.userAgent || 'Web Browser'}</span>
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {new Date(history.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-border">
                <Button
                  variant="destructive"
                  onClick={() => logoutAllDevicesMutation.mutate()}
                  disabled={logoutAllDevicesMutation.isPending}
                  className="h-9 px-4 text-[13px] font-semibold flex items-center gap-2"
                >
                  {logoutAllDevicesMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogOut className="w-4 h-4" />
                  )}
                  Sign Out All Other Devices
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
