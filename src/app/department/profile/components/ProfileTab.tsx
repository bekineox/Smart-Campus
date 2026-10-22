import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  User,
  Mail,
  Building2,
  Hash,
  Award,
  FileText,
  CheckCircle2,
  Loader2,
  Edit2,
  Copy,
  Check,
  X,
  MapPin,
  ThumbsUp,
  ChevronRight,
  TrendingUp,
  Briefcase,
  ClipboardList
} from 'lucide-react';
import Link from 'next/link';
import { StaffIssue, statusConfig, categoryEmoji } from './constants';
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { UseMutationResult } from '@tanstack/react-query';

export interface Profile {
  id: string;
  name: string;
  email: string;
  departmentId?: string | null;
  department?: {
    name: string;
  } | null;
  isManager?: boolean;
}

interface ProfileTabProps {
  profile: Profile | undefined | null;
  isEditing: boolean;
  editName: string;
  updateProfileMutation: UseMutationResult<Profile, Error, { name: string }, unknown>;
  handleSaveProfile: (e: React.FormEvent<HTMLFormElement>) => void;
  setEditName: (name: string) => void;
  setIsEditing: (editing: boolean) => void;
  staffId: string;
  handleCopyId: () => void;
  copied: boolean;
  tasksAssigned: number;
  tasksResolved: number;
  efficiencyScore: number;
  myAssignedIssues: StaffIssue[];
  router: AppRouterInstance;
}

export function ProfileTab({
  profile,
  isEditing,
  editName,
  updateProfileMutation,
  handleSaveProfile,
  setEditName,
  setIsEditing,
  staffId,
  handleCopyId,
  copied,
  tasksAssigned,
  tasksResolved,
  efficiencyScore,
  myAssignedIssues,
  router,
}: ProfileTabProps) {
  const isManager = profile?.isManager ?? false;

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - User Info Card */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border shadow-sm overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b pb-6">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold shadow-md">
                    {profile?.name ? profile.name.charAt(0).toUpperCase() : 'S'}
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold text-foreground flex items-center gap-2">
                      {profile?.name}
                      {isManager && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20">
                          Manager
                        </span>
                      )}
                    </CardTitle>
                    <CardDescription className="text-[13px] capitalize font-medium text-muted-foreground mt-0.5">
                      {profile?.department?.name || 'Unassigned'} Department Staff
                    </CardDescription>
                  </div>
                </div>

                {!isEditing && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditName(profile?.name || '');
                      setIsEditing(true);
                    }}
                    className="h-9 rounded-lg px-3.5 text-[13px] font-semibold border-border hover:bg-secondary flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Profile
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="p-6">
              {isEditing ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-[13px] font-semibold text-muted-foreground">Full Name</Label>
                    <Input
                      id="name"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Full Name"
                      className="h-10 text-[14px]"
                      required
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                      className="h-9 px-4 text-[13px] font-semibold"
                    >
                      {updateProfileMutation.isPending ? (
                        <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4 mr-1.5" />
                      )}
                      Save Changes
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setEditName(profile?.name || '');
                        setIsEditing(false);
                      }}
                      className="h-9 px-4 text-[13px]"
                    >
                      <X className="w-4 h-4 mr-1.5" /> Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Name */}
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Full Name</span>
                      <span className="text-[14px] font-bold text-foreground mt-0.5 block">{profile?.name}</span>
                    </div>
                  </div>

                  {/* Staff ID */}
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                      <Hash className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Staff ID</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[14px] font-bold text-foreground truncate block">{staffId}</span>
                        <button
                          type="button"
                          onClick={handleCopyId}
                          className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                          title="Copy full ID"
                          aria-label="Copy full ID"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Email Address</span>
                      <span className="text-[14px] font-bold text-foreground mt-0.5 block">{profile?.email}</span>
                    </div>
                  </div>

                  {/* Department */}
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Department</span>
                      <span className="text-[14px] font-bold text-foreground mt-0.5 block">{profile?.department?.name || 'Unassigned'}</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Stats */}
        <div className="space-y-6">
          <Card className="border-border shadow-sm bg-gradient-to-b from-primary/5 via-card to-card">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-primary" />
                <CardTitle className="text-[16px] font-bold">Resolution Rate</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="text-center py-2">
                <div className="text-5xl font-black text-foreground tracking-tight flex items-center justify-center gap-1">
                  {efficiencyScore}
                  <span className="text-[16px] font-bold text-primary">%</span>
                </div>
                <p className="text-[13px] text-muted-foreground font-medium mt-1">
                  Assigned Tasks Completion Rate
                </p>
              </div>

              <div className="border-t border-border/60 pt-4 space-y-3">
                <div className="flex justify-between items-center text-[12.5px]">
                  <span className="text-muted-foreground">Tasks Assigned</span>
                  <span className="font-bold text-foreground">{tasksAssigned}</span>
                </div>
                <div className="flex justify-between items-center text-[12.5px]">
                  <span className="text-muted-foreground">Tasks Resolved</span>
                  <span className="font-bold text-emerald-500">{tasksResolved}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Activity List */}
      <div className="space-y-4 mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-foreground">My Assigned Tasks</h2>
          <Link href="/department/assigned-issues">
            <Button variant="ghost" size="sm" className="text-[13px] text-primary hover:underline hover:bg-transparent">
              View All Assigned
              <ChevronRight className="w-4 h-4 ml-0.5" />
            </Button>
          </Link>
        </div>

        {tasksAssigned === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center bg-card border border-border rounded-xl">
            <ClipboardList className="w-8 h-8 text-muted-foreground opacity-40 mb-2" />
            <h4 className="text-[14px] font-semibold text-foreground">No tasks assigned</h4>
            <p className="text-[13px] text-muted-foreground max-w-xs mt-1">Issues assigned to you will show up here.</p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            {myAssignedIssues.slice(0, 5).map((issue: StaffIssue, index: number) => {
              const status = statusConfig[issue.status] || { label: 'Reported', class: 'text-blue-500 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500' };
              const emoji = categoryEmoji[issue.category] || '📋';

              return (
                <div
                  key={issue.id}
                  onClick={() => router.push(`/department/issues/${issue.id}`)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 hover:bg-secondary/40 transition-colors cursor-pointer group ${
                    index < Math.min(myAssignedIssues.length, 5) - 1 ? 'border-b border-border' : ''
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
                        <span>
                          Assigned {new Date(issue.updatedAt || issue.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${status.class}`}>
                      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${status.dot}`} />
                      {status.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
