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
} from 'lucide-react';
import Link from 'next/link';
import { ProfileIssue, statusConfig, categoryEmoji } from './constants';

interface ProfileTabProps {
  profile: any;
  isEditing: boolean;
  editName: string;
  updateProfileMutation: any;
  handleSaveProfile: (e: React.FormEvent) => void;
  setEditName: (name: string) => void;
  setIsEditing: (editing: boolean) => void;
  studentId: string;
  handleCopyId: () => void;
  copied: boolean;
  reputationPoints: number;
  reportsSubmitted: number;
  reportsResolved: number;
  upvotesReceived: number;
  myIssues: ProfileIssue[];
  router: any;
}

export function ProfileTab({
  profile,
  isEditing,
  editName,
  updateProfileMutation,
  handleSaveProfile,
  setEditName,
  setIsEditing,
  studentId,
  handleCopyId,
  copied,
  reputationPoints,
  reportsSubmitted,
  reportsResolved,
  upvotesReceived,
  myIssues,
  router,
}: ProfileTabProps) {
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
                    {profile?.name ? profile.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold text-foreground">
                      {profile?.name}
                    </CardTitle>
                    <CardDescription className="text-[13px] capitalize font-medium text-muted-foreground mt-0.5">
                      {profile?.role?.toLowerCase()} Account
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
                      onClick={() => setIsEditing(false)}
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

                  {/* Student ID */}
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                      <Hash className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Student ID</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[14px] font-bold text-foreground truncate block">{studentId}</span>
                        <button
                          onClick={handleCopyId}
                          className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                          title="Copy full User ID"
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
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Reputation Score */}
        <div className="space-y-6">
          <Card className="border-border shadow-sm bg-gradient-to-b from-primary/5 via-card to-card">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-primary animate-pulse" />
                <CardTitle className="text-[16px] font-bold">Reputation Score</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="text-center py-2">
                <div className="text-5xl font-black text-foreground tracking-tight flex items-center justify-center gap-1">
                  {reputationPoints}
                  <span className="text-[16px] font-bold text-primary">pts</span>
                </div>
                <p className="text-[13px] text-muted-foreground font-medium mt-1">Overall Student Reputation</p>
              </div>

              <div className="border-t border-border/60 pt-4 space-y-3">
                <h4 className="text-[12px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-primary" /> How it is calculated
                </h4>
                <ul className="text-[12.5px] text-muted-foreground space-y-2 leading-relaxed">
                  <li className="flex justify-between items-center">
                    <span>Report Resolved</span>
                    <span className="font-bold text-emerald-500">+50 pts</span>
                  </li>
                  <li className="flex justify-between items-center">
                    <span>Upvote received on a report</span>
                    <span className="font-bold text-primary">+10 pts</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Stat Counter Boxes */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Reports Submitted</p>
            <h3 className="text-3xl font-black text-foreground mt-1.5">{reportsSubmitted}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5 text-primary" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Reports Resolved</p>
            <h3 className="text-3xl font-black text-emerald-500 mt-1.5">{reportsResolved}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[13px] font-semibold text-muted-foreground">Upvotes Received</p>
            <h3 className="text-3xl font-black text-purple-500 mt-1.5">{upvotesReceived}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center flex-shrink-0">
            <ThumbsUp className="w-5 h-5 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Recent Activity / Reports */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-foreground">My Recent Reports</h2>
          <Link href="/student/my-reports">
            <Button variant="ghost" size="sm" className="text-[13px] text-primary hover:underline hover:bg-transparent">
              View All Reports <ChevronRight className="w-4 h-4 ml-0.5" />
            </Button>
          </Link>
        </div>

        {reportsSubmitted === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center bg-card border border-border rounded-xl">
            <FileText className="w-8 h-8 text-muted-foreground opacity-40 mb-2" />
            <h4 className="text-[14px] font-semibold text-foreground">No reports yet</h4>
            <p className="text-[13px] text-muted-foreground max-w-xs mt-1">Issues you submit will show up here.</p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            {myIssues.slice(0, 5).map((issue, index) => {
              const status = statusConfig[issue.status] || { label: 'Reported', class: 'text-blue-500 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500' };
              const emoji = categoryEmoji[issue.category] || '📋';
              const deptName = issue.assignedDepartment?.name || 'Not Assigned';

              return (
                <div
                  key={issue.id}
                  onClick={() => router.push(`/student/issues/${issue.id}`)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 hover:bg-secondary/40 transition-colors cursor-pointer group ${
                    index < Math.min(myIssues.length, 5) - 1 ? 'border-b border-border' : ''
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
                      <span className="text-[12px] font-semibold">{issue.upvotes?.length || 0}</span>
                      <ChevronRight className="w-4 h-4 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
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
