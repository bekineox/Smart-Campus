import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ShieldAlert } from 'lucide-react';
import { SettingsCard } from './SettingsCard';
import { AdminProfile } from './types';

interface GeneralTabProps {
  profile: AdminProfile;
  editName: string;
  setEditName: (name: string) => void;
  handleSaveProfile: (event: React.FormEvent<HTMLFormElement>) => void;
  isUpdating: boolean;
  adminId: string;
}

export const GeneralTab = ({
  profile,
  editName,
  setEditName,
  handleSaveProfile,
  isUpdating,
  adminId,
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
      <div className="border border-border/60 rounded-xl overflow-hidden shadow-sm bg-card mb-8">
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
        <div className="px-6 md:px-8 py-3 bg-secondary/30 border-t border-border/60">
          <p className="text-[13px] text-muted-foreground">
            To change your email, contact IT Support.
          </p>
        </div>
      </div>

      {/* Account Overview */}
      <div className="border border-border/60 rounded-xl overflow-hidden shadow-sm bg-card mb-8">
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
              <div className="flex items-center gap-2 text-[14px] font-medium text-emerald-600">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Active
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
