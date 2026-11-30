import { Building2, Check, Edit2, Loader2, Mail, Shield, User, Wrench, X } from 'lucide-react';
import { getAvailabilityLabel } from '@/features/departments/utils/staff-workload';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { UseMutationResult } from '@tanstack/react-query';
import type { Profile } from './constants';

interface ProfileTabProps {
  profile: Profile | undefined;
  isEditing: boolean;
  editName: string;
  editSpecialty: string;
  updateProfileMutation: UseMutationResult<
    Profile,
    Error,
    { name: string; specialty: string | null },
    unknown
  >;
  handleSaveProfile: (e: React.FormEvent<HTMLFormElement>) => void;
  setEditName: (name: string) => void;
  setEditSpecialty: (specialty: string) => void;
  setIsEditing: (editing: boolean) => void;
}

export function ProfileTab({
  profile,
  isEditing,
  editName,
  editSpecialty,
  updateProfileMutation,
  handleSaveProfile,
  setEditName,
  setEditSpecialty,
  setIsEditing,
}: ProfileTabProps) {
  const isManager = profile?.isManager ?? false;

  return (
    <Card className="border-border">
      <CardHeader className="border-b border-border/70 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--surface-mint)] text-lg font-semibold text-primary dark:bg-primary/15 dark:text-[#7FE0C7]">
              {profile?.name ? profile.name.charAt(0).toUpperCase() : 'S'}
            </div>
            <div>
              <CardTitle className="flex items-center gap-2 text-[17px] font-semibold text-foreground">
                {profile?.name}
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-foreground">
                  <Shield className="h-3 w-3 text-primary" />
                  {isManager ? 'Department Manager' : 'Staff Technician'}
                </span>
              </CardTitle>
              <CardDescription className="mt-0.5 flex flex-wrap items-center gap-2 text-[12.5px]">
                <span>{profile?.department?.name || 'Unassigned'} Department</span>
                {profile?.availability && (
                  <span className="rounded-md border border-border bg-secondary/60 px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                    {getAvailabilityLabel(profile.availability)}
                  </span>
                )}
                {profile?.specialty && (
                  <span className="rounded-md border border-[var(--surface-mint-border)]/50 bg-[var(--surface-mint)]/60 px-2 py-0.5 text-[11px] font-medium text-[var(--color-status-open-fg)] dark:border-primary/30 dark:bg-primary/15 dark:text-[#7FE0C7]">
                    {profile.specialty}
                  </span>
                )}
              </CardDescription>
            </div>
          </div>

          {!isEditing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditName(profile?.name || '');
                setEditSpecialty(profile?.specialty || '');
                setIsEditing(true);
              }}
              className="h-9 gap-1.5"
            >
              <Edit2 className="h-3.5 w-3.5" />
              Edit Profile
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {isEditing ? (
          <form onSubmit={handleSaveProfile} className="max-w-md space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-[13px] font-medium text-foreground">
                Full Name
              </Label>
              <Input
                id="name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Full Name"
                className="h-10"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="specialty" className="text-[13px] font-medium text-foreground">
                Trade Specialty <span className="font-normal text-muted-foreground">(Optional)</span>
              </Label>
              <Input
                id="specialty"
                value={editSpecialty}
                onChange={(e) => setEditSpecialty(e.target.value)}
                placeholder="e.g. Plumbing, High-Voltage Electrical, HVAC"
                maxLength={80}
                className="h-10"
              />
              <p className="text-[11.5px] text-muted-foreground">
                Shown in team rosters and dispatch pickers. Leave blank to clear.
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <Button
                type="submit"
                size="sm"
                disabled={updateProfileMutation.isPending}
                className="h-9 px-4"
              >
                {updateProfileMutation.isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="mr-1.5 h-3.5 w-3.5" />
                )}
                Save Changes
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditName(profile?.name || '');
                  setEditSpecialty(profile?.specialty || '');
                  setIsEditing(false);
                }}
                className="h-9 px-3"
              >
                <X className="mr-1.5 h-3.5 w-3.5" />
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <User className="h-3.5 w-3.5" />
                Full Name
              </dt>
              <dd className="text-[14px] font-medium text-foreground">{profile?.name}</dd>
            </div>

            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />
                Email Address
              </dt>
              <dd className="text-[14px] font-medium text-foreground break-all">
                {profile?.email}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Building2 className="h-3.5 w-3.5" />
                Department
              </dt>
              <dd className="text-[14px] font-medium text-foreground">
                {profile?.department?.name || 'Unassigned'}
              </dd>
            </div>

            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Wrench className="h-3.5 w-3.5" />
                Trade Specialty
              </dt>
              <dd className="text-[14px] font-medium text-foreground">
                {profile?.specialty || (
                  <span className="font-normal text-muted-foreground">Not specified</span>
                )}
              </dd>
            </div>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
