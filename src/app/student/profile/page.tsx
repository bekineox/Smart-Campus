'use client';

import { fetchWithAuth, clearAuth, LoginHistoryEntry } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import type { SecurityInfo } from '@/lib/types/security';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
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
  Shield,
  Key,
  LogOut,
  Monitor,
  Globe,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { Issue } from '@prisma/client';

type ProfileIssue = Issue & {
  assignedDepartment?: { name: string } | null;
  upvotes?: { id: string }[]; // The component expects an array here
  hasUpvoted?: boolean;
  _count?: { upvotes: number };
};

// Status config mapping for issues list
const statusConfig: Record<string, { label: string; class: string; dot: string }> = {
  REPORTED: { label: 'Reported', class: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500' },
  ASSIGNED: { label: 'Assigned', class: 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20', dot: 'bg-yellow-500' },
  IN_PROGRESS: { label: 'In Progress', class: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20', dot: 'bg-amber-500' },
  VERIFICATION: { label: 'Verification', class: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20', dot: 'bg-purple-500' },
  RESOLVED: { label: 'Resolved', class: 'text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20', dot: 'bg-green-500' },
  REJECTED: { label: 'Rejected', class: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20', dot: 'bg-red-500' },
};

const categoryEmoji: Record<string, string> = {
  DORMITORY: '🏠',
  WATER: '💧',
  ELECTRICITY: '⚡',
  CLASSROOM: '📚',
  CAFETERIA: '🍽️',
  ENVIRONMENT: '🌿',
  SECURITY: '🔒',
};

export default function StudentProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

  // Tab State
  const [activeTab, setActiveTab] = useState<'profile' | 'settings'>('profile');

  // Profile Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // Password Change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  // Fetch current profile details
  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile');
      if (!res.ok) throw new Error('Failed to fetch profile');
      const data = await res.json();
      setEditName(data.name || '');
      return data;
    },
  });

  // Fetch all issues to compute user stats & recent activity list
  const { data: issues, isLoading: isIssuesLoading } = useQuery<ProfileIssue[]>({
    queryKey: ['issues'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/issues');
      if (!res.ok) throw new Error('Failed to fetch issues');
      const { data } = await res.json();
      return data;
    },
  });

  // Fetch security info for settings tab
  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery<SecurityInfo>({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/security-info');
      if (!res.ok) throw new Error('Failed to fetch security info');
      return res.json();
    },
    enabled: activeTab === 'settings',
  });

  // Mutation to update profile details
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      const res = await fetchWithAuth('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update profile');
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['profile'], data);
      setIsEditing(false);
      setSuccessMsg('Profile updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  // Mutation to change password
  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to change password');
      }
      return res.json();
    },
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg('Password changed successfully! Please log in again.');
      setTimeout(() => {
        setSuccessMsg('');
        clearAuth();
      }, 2000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  // Mutation to log out of all devices
  const logoutAllDevicesMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/auth/logout-all-devices', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to revoke sessions');
      return res.json();
    },
    onSuccess: () => {
      setSuccessMsg('All active sessions signed out. Redirecting to login...');
      setTimeout(() => clearAuth(), 1500);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleCopyId = () => {
    if (profile?.id) {
      navigator.clipboard.writeText(profile.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      setErrorMsg('Name cannot be empty.');
      return;
    }
    updateProfileMutation.mutate({ name: editName.trim() });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg('Please fill in all password fields.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    changePasswordMutation.mutate();
  };

  // Computations
  const myIssues = issues?.filter((i) => i.authorId === profile?.id) || [];
  const reportsSubmitted = myIssues.length;
  const reportsResolved = myIssues.filter((i) => i.status === 'RESOLVED').length;
  const upvotesReceived = myIssues.reduce((sum, issue) => sum + (issue.upvotes?.length || 0), 0);
  const reputationPoints = (upvotesReceived * 10) + (reportsResolved * 50);
  const studentId = profile?.id ? `STU-${profile.id.slice(0, 8).toUpperCase()}` : 'STU-00000000';

  const isLoading = isProfileLoading || isIssuesLoading;

  return (
    <div className="min-h-screen bg-background pb-12">
      <Topbar title="Profile & Settings" subtitle="Manage your account profile, change password, and security preferences." />

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border border-border rounded-xl">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading profile details...</p>
          </div>
        ) : (
          <>
            {/* Feedback Alerts */}
            {successMsg && (
              <div className="p-4 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-xl text-[14px] font-semibold flex items-center gap-2">
                <Check className="w-4 h-4" /> {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-xl text-[14px] font-semibold flex items-center gap-2">
                <X className="w-4 h-4" /> {errorMsg}
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Button
                variant={activeTab === 'profile' ? 'default' : 'ghost'}
                onClick={() => setActiveTab('profile')}
                className="h-9 rounded-lg px-4 text-[13px] font-semibold flex items-center gap-2"
              >
                <User className="w-4 h-4" /> Profile & Contributions
              </Button>
              <Button
                variant={activeTab === 'settings' ? 'default' : 'ghost'}
                onClick={() => setActiveTab('settings')}
                className="h-9 rounded-lg px-4 text-[13px] font-semibold flex items-center gap-2"
              >
                <Settings className="w-4 h-4" /> Security & Account Settings
              </Button>
            </div>

            {activeTab === 'profile' ? (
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
                                {profile?.role.toLowerCase()} Account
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
            ) : (
              /* Settings & Security Tab */
              <div className="space-y-6">
                {/* Change Password Card */}
                <Card className="border-border shadow-sm">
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
                <Card className="border-border shadow-sm">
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
                          <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-1">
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
            )}
          </>
        )}
      </div>
    </div>
  );
}
