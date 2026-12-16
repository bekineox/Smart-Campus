import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Info, Loader2 } from 'lucide-react';

interface SecurityTabProps {
  currentPassword: string;
  setCurrentPassword: (password: string) => void;
  newPassword: string;
  setNewPassword: (password: string) => void;
  confirmPassword: string;
  setConfirmPassword: (password: string) => void;
  handlePasswordChange: (event: React.FormEvent<HTMLFormElement>) => void;
  isPending: boolean;
  description?: string;
  /** False for Google OAuth accounts that have never set an explicit password yet. */
  hasPassword?: boolean;
}

export const SecurityTab = ({
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  handlePasswordChange,
  isPending,
  description,
  hasPassword = true,
}: SecurityTabProps) => {
  const effectiveDescription =
    description ??
    (hasPassword
      ? 'Ensure your account is using a strong password to stay secure.'
      : 'Your account was created with Google Sign-In. Set a password below to enable email & password sign-in.');

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <form
        onSubmit={handlePasswordChange}
        className="border border-border/60 rounded-lg overflow-hidden shadow-[inset_0_1px_0_var(--specular-edge)] bg-card mb-8"
      >
        <div className="p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              {hasPassword ? 'Change Password' : 'Set Account Password'}
            </h3>
            <p className="text-[14px] text-muted-foreground mt-1">
              {effectiveDescription}
            </p>
          </div>

          {!hasPassword && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-primary/25 bg-primary/5 p-3.5 text-[13px] text-foreground max-w-md"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                No current password is required because you signed in with Google. Once saved, you can sign in with either Google or your campus email and password.
              </span>
            </div>
          )}

          <div className="space-y-4 max-w-md">
            {hasPassword && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-[12px] font-medium text-primary hover:underline"
                  >
                    Forgot current password?
                  </Link>
                </div>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
          </div>
        </div>

        <div className="px-6 md:px-8 py-3 bg-secondary/30 border-t border-border/60 flex items-center justify-between gap-4">
          <p className="text-[13px] text-muted-foreground">
            Passwords must be at least 8 characters.
          </p>
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {hasPassword ? 'Update Password' : 'Set Password'}
          </Button>
        </div>
      </form>
    </div>
  );
};
