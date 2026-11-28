import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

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
  description = 'Ensure your account is using a strong password to stay secure.',
}: SecurityTabProps) => {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <form
        onSubmit={handlePasswordChange}
        className="border border-border/60 rounded-xl overflow-hidden shadow-card bg-card mb-8"
      >
        <div className="p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Change Password
            </h3>
            <p className="text-[14px] text-muted-foreground mt-1">
              {description}
            </p>
          </div>

          <div className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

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
            Update Password
          </Button>
        </div>
      </form>
    </div>
  );
};
