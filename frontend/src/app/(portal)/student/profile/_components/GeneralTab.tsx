import React, { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Hash, User, Mail, Award, TrendingUp, FileText, CheckCircle2, ThumbsUp, ChevronRight, MapPin, Building2 } from 'lucide-react';
import { SettingsCard } from '@/features/users/components/profile/SettingsCard';
import { SavedCampusZonesPicker } from '@/features/issues/components/SavedCampusZonesPicker';
import { ProfileIssue, statusConfig, categoryEmoji, getIssueUpvoteCount } from './constants';
import { CAMPUS_IMPACT_SCORE_RULES } from '@/features/dashboard/utils/campus-impact';
import type { AuthenticatedUser } from '@smart-campus/shared';

interface GeneralTabProps {
  profile: AuthenticatedUser & { savedZones?: string[]; studentId?: string | null };
  handleSaveProfile: (event: React.FormEvent<HTMLFormElement>, name: string) => void;
  onSaveZones?: (zones: string[]) => void;
  isUpdating: boolean;
  studentId?: string | null;
  accountId?: string;
  reputationPoints: number;
  rank?: number | null;
  earnedBadgesCount?: number;
  totalBadgesCount?: number;
  reportsSubmitted: number;
  reportsResolved: number;
  upvotesReceived: number;
  myIssues: ProfileIssue[];
  router: ReturnType<typeof import('next/navigation').useRouter>;
}

export const GeneralTab = ({
  profile,
  handleSaveProfile,
  onSaveZones,
  isUpdating,
  studentId,
  accountId,
  reputationPoints,
  rank = null,
  earnedBadgesCount,
  totalBadgesCount,
  reportsSubmitted,
  reportsResolved,
  upvotesReceived,
  myIssues,
  router,
}: GeneralTabProps) => {
  const [editName, setEditName] = useState(profile?.name || '');

  useEffect(() => {
    setEditName(profile?.name || '');
  }, [profile?.name]);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <SettingsCard
        title="Display Name"
        description="This is your official name on the Smart Campus platform."
        onSubmit={(e) => handleSaveProfile(e, editName)}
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

      {onSaveZones && (
        <SettingsCard
          title="Saved Campus Zones (My Buildings)"
          description="Pin 1–3 buildings you live or study in for live outage watch and blocker alerts on your dashboard."
        >
          <SavedCampusZonesPicker
            savedZones={profile?.savedZones ?? []}
            isSaving={isUpdating}
            onChangeZones={onSaveZones}
            submitLabel="Save Pinned Buildings"
          />
        </SettingsCard>
      )}

      {/* Account Overview */}
      <div className="border border-border/60 rounded-lg overflow-hidden shadow-[inset_0_1px_0_var(--specular-edge)] bg-card mb-8">
        <div className="p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Account Overview
            </h3>
            <p className="text-[14px] text-muted-foreground mt-1">
              Read-only details about your student profile.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
            {/* Avatar */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Avatar
              </p>
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg shadow-sm">
                {profile?.name?.charAt(0).toUpperCase() || 'S'}
              </div>
            </div>

            {/* Role */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Role
              </p>
              <div className="flex items-center gap-1.5 text-[13px] font-medium">
                <User className="w-4 h-4 text-primary" />
                Student
              </div>
            </div>

            {/* Email */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Email Address
              </p>
              <div className="flex items-center gap-1.5 text-[13px] font-medium">
                <Mail className="w-4 h-4 text-muted-foreground" />
                {profile?.email}
              </div>
            </div>

            {/* Campus / Account ID */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                {studentId ? 'Student ID' : 'Account Reference'}
              </p>
              <div className="flex items-center gap-1.5 text-[13px] font-mono font-medium">
                <Hash className="w-4 h-4 shrink-0 text-muted-foreground" />
                <span className="truncate" title={studentId || accountId || profile?.id}>
                  {studentId || accountId || profile?.id || 'University Email Verified'}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="px-6 md:px-8 py-3 bg-secondary/30 border-t border-border/60">
          <p className="text-[13px] text-muted-foreground">
            To change your email or student ID, contact IT Support.
          </p>
        </div>
      </div>

      {/* Campus Impact Score */}
      <div className="mica-surface mb-8 overflow-hidden rounded-lg">
        <div className="p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-primary animate-pulse" />
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                Campus Impact Score
              </h3>
            </div>
            {(rank || totalBadgesCount !== undefined) && (
              <div className="flex items-center gap-2 text-[12px]">
                {rank && (
                  <span className="inline-flex items-center rounded-full border border-border bg-card/85 px-2.5 py-0.5 font-semibold text-[var(--color-status-open-fg)] dark:border-primary/30 dark:bg-primary/15 dark:text-sky-300">
                    Rank #{rank}
                  </span>
                )}
                {totalBadgesCount !== undefined && earnedBadgesCount !== undefined && (
                  <span className="text-muted-foreground font-medium">
                    {earnedBadgesCount}/{totalBadgesCount} badges
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="text-5xl font-black text-foreground tracking-tight flex items-center gap-1">
                {reputationPoints}
                <span className="text-[16px] font-bold text-primary">pts</span>
              </div>
              <p className="text-[13px] text-muted-foreground font-medium mt-2">
                Unified Campus Impact &amp; Reputation
              </p>
            </div>

            <div className="border-t border-border/60 pt-6">
               <h4 className="text-[12px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-3">
                  <TrendingUp className="w-3.5 h-3.5 text-primary" /> How it is calculated
                </h4>
                <ul className="text-[13px] text-muted-foreground space-y-2 max-w-sm">
                  {CAMPUS_IMPACT_SCORE_RULES.map((rule) => (
                    <li key={rule.label} className="flex justify-between items-center">
                      <span>{rule.label}</span>
                      <span
                        className={
                          rule.tone === 'emerald'
                            ? 'font-bold text-emerald-700 dark:text-emerald-400'
                            : 'font-bold text-primary'
                        }
                      >
                        {rule.unitLabel}
                      </span>
                    </li>
                  ))}
                </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stat Counter Boxes */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-card border border-border rounded-lg p-5 flex items-center justify-between shadow-[inset_0_1px_0_var(--specular-edge)]">
          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Reports Submitted</p>
            <h3 className="text-3xl font-black text-foreground mt-1.5">{reportsSubmitted}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5 text-primary" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-5 flex items-center justify-between shadow-[inset_0_1px_0_var(--specular-edge)]">
          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Reports Resolved</p>
            <h3 className="text-3xl font-black text-emerald-700 dark:text-emerald-400 mt-1.5">{reportsResolved}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-5 flex items-center justify-between shadow-[inset_0_1px_0_var(--specular-edge)]">
          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Upvotes Received</p>
            <h3 className="text-3xl font-black text-primary mt-1.5">{upvotesReceived}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
            <ThumbsUp className="w-5 h-5 text-primary" />
          </div>
        </div>
      </div>

      {/* Recent Activity / Reports */}
      <div className="space-y-4 mb-8">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-foreground">My Recent Reports</h2>
          <ButtonLink
            href="/student/my-reports"
            variant="ghost"
            size="sm"
            className="text-[13px] text-primary hover:underline hover:bg-transparent"
          >
            View All Reports <ChevronRight className="w-4 h-4 ml-0.5" />
          </ButtonLink>
        </div>

        {reportsSubmitted === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center bg-card border border-border/60 rounded-lg">
            <FileText className="w-8 h-8 text-muted-foreground opacity-40 mb-2" />
            <h4 className="text-[14px] font-semibold text-foreground">No reports yet</h4>
            <p className="text-[13px] text-muted-foreground max-w-xs mt-1">Issues you submit will show up here.</p>
          </div>
        ) : (
          <div className="bg-card border border-border/60 rounded-lg overflow-hidden shadow-[inset_0_1px_0_var(--specular-edge)]">
            {myIssues.slice(0, 5).map((issue, index) => {
              const status = statusConfig[issue.status] || statusConfig.REPORTED;
              const emoji = categoryEmoji[issue.category] || '📋';
              const deptName = issue.assignedDepartment?.name || 'Not Assigned';

              return (
                <div
                  key={issue.id}
                  onClick={() => router.push(`/student/issues/${issue.id}`)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 hover:bg-secondary/40 transition-colors cursor-pointer group ${
                    index < Math.min(myIssues.length, 5) - 1 ? 'border-b border-border/60' : ''
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0 text-[18px]">
                      {emoji}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <h4 className="text-[14px] font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                        {issue.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-[12px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {issue.location}
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" />
                          {deptName}
                        </span>
                        <span>·</span>
                        <span>{new Date(issue.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${status.class}`}>
                      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${status.dot}`} />
                      {status.label}
                    </span>

                    <div className="flex items-center gap-2 text-muted-foreground">
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span className="text-[12px] font-semibold">{getIssueUpvoteCount(issue)}</span>
                      <ChevronRight className="w-4 h-4 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
