'use client';

import { fetchWithAuth, clearAuth, LoginHistoryEntry } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import type { SecurityInfo } from '@/lib/types/security';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  User,
  Mail,
  Building2,
  Hash,
  Briefcase,
  Loader2,
  Edit2,
  Copy,
  Check,
  X,
  MapPin,
  ChevronRight,
  ClipboardList,
  Settings,
  Key,
  Shield,
  LogOut,
  Monitor,
} from 'lucide-react';
import Link from 'next/link';
import { Issue } from '@prisma/client';

interface StaffIssue {
  id: string;
  title: string;
  category: string;
  status: string;
  location: string;
  assignedStaffId?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface LoginHistoryItem {
  id: string;
  ipAddress: string;
  userAgent?: string | null;
  timestamp: string;
}

interface SecurityInfo {
  activeSessions: number;
  accountCreated?: string;
  loginHistory: LoginHistoryItem[];
}

interface Profile {
  id: string;
  name: string;
  email: string;
  departmentId?: string | null;
  department?: {
    name: string;
  } | null;
  isManager?: boolean;
}

const statusConfig: Record<
  string,
  {
    label: string;
    class: string;
    dot: string;
  }
> = {
  REPORTED: {
    label: 'Reported',
    class:
      'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20',
    dot: 'bg-blue-500',
  },
  ASSIGNED: {
    label: 'Assigned',
    class:
      'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
    dot: 'bg-yellow-500',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    class:
      'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
    dot: 'bg-amber-500',
  },
  VERIFICATION: {
    label: 'Verification',
    class:
      'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20',
    dot: 'bg-purple-500',
  },
  RESOLVED: {
    label: 'Resolved',
    class:
      'text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20',
    dot: 'bg-green-500',
  },
  REJECTED: {
    label: 'Rejected',
    class:
      'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20',
    dot: 'bg-red-500',
  },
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

export default function StaffProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'profile' | 'settings'>(
    'profile',
  );

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  /*
   * Authentication guard.
   *
   * The token itself is only needed by fetchWithAuth, so there is
   * no reason to keep a duplicate token in component state.
   */
  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      router.replace('/login');
    }
  }, [router]);

  /*
   * Profile
   */
  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
  } = useQuery<Profile>({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/profile');

      if (!response.ok) {
        throw new Error('Failed to fetch profile');
      }

      return response.json();
    },
  });

  /*
   * Keep the edit form synchronized with the fetched profile.
   */
  useEffect(() => {
    if (profile) {
      setEditName(profile.name ?? '');
    }
  }, [profile]);

  /*
   * Staff issues
   */
  const {
    data: issues = [],
    isLoading: isIssuesLoading,
  } = useQuery<StaffIssue[]>({
    queryKey: ['staff-issues'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/issues');

      if (!response.ok) {
        throw new Error('Failed to fetch issues');
      }

      const { data } = await response.json();

      return data;
    },
  });

  // Fetch security info for settings tab
  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery<SecurityInfo>({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/auth/security-info');

      if (!response.ok) {
        throw new Error('Failed to fetch security information');
      }

      return response.json();
    },
    enabled: activeTab === 'settings',
  });

  /*
   * Update profile
   */
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      const response = await fetchWithAuth('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        throw new Error(
          error.message || 'Failed to update profile',
        );
      }

      return response.json();
    },

    onSuccess: (updatedProfile: Profile) => {
      queryClient.setQueryData(['profile'], updatedProfile);

      setIsEditing(false);
      setSuccessMsg('Profile updated successfully.');

      window.setTimeout(() => {
        setSuccessMsg('');
      }, 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  /*
   * Change password
   */
  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        throw new Error(
          error.message || 'Failed to change password',
        );
      }

      return response.json();
    },

    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setSuccessMsg(
        'Password changed successfully. Please log in again.',
      );

      window.setTimeout(() => {
        clearAuth();
      }, 2000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  /*
   * Sign out all devices
   */
  const logoutAllDevicesMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(
        '/api/auth/logout-all-devices',
        {
          method: 'POST',
        },
      );

      if (!response.ok) {
        throw new Error('Failed to revoke active sessions');
      }

      return response.json();
    },

    onSuccess: () => {
      setSuccessMsg(
        'All active sessions have been signed out. Redirecting to login...',
      );

      window.setTimeout(() => {
        clearAuth();
      }, 1500);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  /*
   * Handlers
   */
  const handleCopyId = async () => {
    if (!profile?.id) {
      return;
    }

    try {
      await navigator.clipboard.writeText(profile.id);

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setErrorMsg('Unable to copy staff ID.');
    }
  };

  const handleSaveProfile = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = editName.trim();

    if (!name) {
      setErrorMsg('Name cannot be empty.');
      return;
    }

    updateProfileMutation.mutate({
      name,
    });
  };

  const handleChangePassword = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setErrorMsg('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg('Please fill in all password fields.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMsg(
        'New password must be at least 8 characters long.',
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    changePasswordMutation.mutate();
  };

  /*
   * Derived data
   */
  const isManager = profile?.isManager ?? false;
  const myAssignedIssues = issues?.filter((i: Issue) => i.assignedStaffId === profile?.id) || [];
  const tasksAssigned = myAssignedIssues.length;
  const tasksResolved = myAssignedIssues.filter((i: Issue) => i.status === 'RESOLVED').length;
  const efficiencyScore = tasksAssigned > 0 ? Math.round((tasksResolved / tasksAssigned) * 100) : 0;
  const staffId = profile?.id ? `STF-${profile.id.slice(0, 8).toUpperCase()}` : 'STF-00000000';

  const isLoading = isProfileLoading || isIssuesLoading;

  /*
   * Loading state
   */
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-12">
        <Topbar
          title="Profile & Settings"
          subtitle="Manage your staff details, department assignment, password, and security settings."
        />

        <div className="p-6 max-w-5xl mx-auto">
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border border-border rounded-xl">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">
              Loading profile details...
            </p>
          </div>
        </div>
      </div>
    );
  }

  /*
   * Error state
   */
  if (isProfileError || !profile) {
    return (
      <div className="min-h-screen bg-background pb-12">
        <Topbar
          title="Profile & Settings"
          subtitle="Manage your staff details, department assignment, password, and security settings."
        />

        <div className="p-6 max-w-5xl mx-auto">
          <div className="flex flex-col items-center justify-center py-16 text-center bg-card border border-border rounded-xl">
            <X className="w-8 h-8 text-destructive mb-3" />

            <h3 className="text-[15px] font-bold text-foreground">
              Unable to load your profile
            </h3>

            <p className="text-[13px] text-muted-foreground mt-1">
              Please refresh the page or sign in again.
            </p>

            <Button
              className="mt-4"
              onClick={() => window.location.reload()}
            >
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <Topbar
        title="Profile & Settings"
        subtitle="Manage your staff details, department assignment, password, and security settings."
      />

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        {/* Feedback alerts */}
        {successMsg && (
          <div className="p-4 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-xl text-[14px] font-semibold flex items-center gap-2">
            <Check className="w-4 h-4" />
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-xl text-[14px] font-semibold flex items-center gap-2">
            <X className="w-4 h-4" />
            {errorMsg}
          </div>
        )}

        {/* Navigation tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Button
            variant={activeTab === 'profile' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('profile')}
            className="h-9 rounded-lg px-4 text-[13px] font-semibold flex items-center gap-2"
          >
            <User className="w-4 h-4" />
            Staff Profile & Workload
          </Button>

          <Button
            variant={activeTab === 'settings' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('settings')}
            className="h-9 rounded-lg px-4 text-[13px] font-semibold flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            Security & Account Settings
          </Button>
        </div>

        {activeTab === 'profile' ? (
          <>
            {/* Profile overview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <Card className="border-border shadow-sm overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b pb-6">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-white text-2xl font-bold shadow-md">
                          {profile.name
                            ? profile.name.charAt(0).toUpperCase()
                            : 'S'}
                        </div>

                        <div>
                          <CardTitle className="text-xl font-bold text-foreground flex items-center gap-2">
                            {profile.name}

                            {isManager && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                Manager
                              </span>
                            )}
                          </CardTitle>

                          <CardDescription className="text-[13px] capitalize font-medium text-muted-foreground mt-0.5">
                            {profile.department?.name || 'Unassigned'}{' '}
                            Department Staff
                          </CardDescription>
                        </div>
                      </div>

                      {!isEditing && (
                        <Button
                          variant="outline"
                          onClick={() => {
                            setEditName(profile.name || '');
                            setIsEditing(true);
                          }}
                          className="h-9 rounded-lg px-3.5 text-[13px] font-semibold border-border hover:bg-secondary flex items-center gap-1.5"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit Profile
                        </Button>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="p-6">
                    {isEditing ? (
                      <form
                        onSubmit={handleSaveProfile}
                        className="space-y-4"
                      >
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="name"
                            className="text-[13px] font-semibold text-muted-foreground"
                          >
                            Full Name
                          </Label>

                          <Input
                            id="name"
                            value={editName}
                            onChange={(event) =>
                              setEditName(event.target.value)
                            }
                            placeholder="Full Name"
                            className="h-10 text-[14px]"
                            required
                          />
                        </div>

                        <div className="flex gap-2 pt-2">
                          <Button
                            type="submit"
                            disabled={
                              updateProfileMutation.isPending
                            }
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
                              setEditName(profile.name || '');
                              setIsEditing(false);
                            }}
                            className="h-9 px-4 text-[13px]"
                          >
                            <X className="w-4 h-4 mr-1.5" />
                            Cancel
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
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                              Full Name
                            </span>

                            <span className="text-[14px] font-bold text-foreground mt-0.5 block">
                              {profile.name}
                            </span>
                          </div>
                        </div>

                        {/* Staff ID */}
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                            <Hash className="w-4 h-4" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                              Staff ID
                            </span>

                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[14px] font-bold text-foreground truncate block">
                                {staffId}
                              </span>

                              <button
                                type="button"
                                onClick={handleCopyId}
                                className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                                title="Copy full User ID"
                              >
                                {copied ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Email */}
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                            <Mail className="w-4 h-4" />
                          </div>

                  {tasksAssigned === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center bg-card border border-border rounded-xl">
                      <ClipboardList className="w-8 h-8 text-muted-foreground opacity-40 mb-2" />
                      <h4 className="text-[14px] font-semibold text-foreground">No tasks assigned</h4>
                      <p className="text-[13px] text-muted-foreground max-w-xs mt-1">Issues assigned to you will show up here.</p>
                    </div>
                  ) : (
                    <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                      {myAssignedIssues.slice(0, 5).map((issue: Issue, index: number) => {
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

                            <span className="text-[14px] font-bold text-foreground mt-0.5 block">
                              {profile.email}
                            </span>
                          </div>
                        </div>

                        {/* Department */}
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                            <Building2 className="w-4 h-4" />
                          </div>

                          <div>
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                              Department
                            </span>

                            <span className="text-[14px] font-bold text-foreground mt-0.5 block">
                              {profile.department?.name ||
                                'Unassigned'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  </CardContent>
                </Card>
              </div>

              {/* Resolution rate */}
              <div className="space-y-6">
                <Card className="border-border shadow-sm bg-gradient-to-b from-primary/5 via-card to-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-primary" />
                      <CardTitle className="text-[16px] font-bold">
                        Resolution Rate
                      </CardTitle>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-5">
                    <div className="text-center py-2">
                      <div className="text-5xl font-black text-foreground tracking-tight flex items-center justify-center gap-1">
                        {efficiencyScore}
                        <span className="text-[16px] font-bold text-primary">
                          %
                        </span>
                      </div>

                      <p className="text-[13px] text-muted-foreground font-medium mt-1">
                        Assigned Tasks Completion Rate
                      </p>
                    </div>

                    <div className="border-t border-border/60 pt-4 space-y-3">
                      <div className="flex justify-between items-center text-[12.5px]">
                        <span className="text-muted-foreground">
                          Tasks Assigned
                        </span>

                        <span className="font-bold text-foreground">
                          {tasksAssigned}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-[12.5px]">
                        <span className="text-muted-foreground">
                          Tasks Resolved
                        </span>

                        <span className="font-bold text-emerald-500">
                          {tasksResolved}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Assigned workload */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-bold text-foreground">
                  My Assigned Tasks
                </h2>

                <Link href="/department/assigned-issues">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[13px] text-primary hover:underline hover:bg-transparent"
                  >
                    View All Assigned
                    <ChevronRight className="w-4 h-4 ml-0.5" />
                  </Button>
                </Link>
              </div>

              {tasksAssigned === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center bg-card border border-border rounded-xl">
                  <ClipboardList className="w-8 h-8 text-muted-foreground opacity-40 mb-2" />

                  <h4 className="text-[14px] font-semibold text-foreground">
                    No tasks assigned
                  </h4>

                  <p className="text-[13px] text-muted-foreground max-w-xs mt-1">
                    Issues assigned to you will show up here.
                  </p>
                </div>
              ) : (
                <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                  {myAssignedIssues
                    .slice(0, 5)
                    .map((issue, index) => {
                      const status =
                        statusConfig[issue.status] ??
                        statusConfig.REPORTED;

                      const emoji =
                        categoryEmoji[issue.category] ?? '📋';

                      return (
                        <div
                          key={issue.id}
                          onClick={() =>
                            router.push(
                              `/department/issues/${issue.id}`,
                            )
                          }
                          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 hover:bg-secondary/40 transition-colors cursor-pointer group ${
                            index <
                            Math.min(myAssignedIssues.length, 5) - 1
                              ? 'border-b border-border'
                              : ''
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
                                  Assigned{' '}
                                  {new Date(
                                    issue.updatedAt ||
                                      issue.createdAt,
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${status.class}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${status.dot}`}
                              />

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
        ) : (
          /* Security & Account Settings */
          <div className="space-y-6">
            {/* Change password */}
            <Card className="border-border shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-primary" />

                  <CardTitle className="text-lg font-bold">
                    Change Password
                  </CardTitle>
                </div>

                <CardDescription className="text-[13px] text-muted-foreground">
                  Ensure your staff account remains secure by updating
                  your password periodically.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form
                  onSubmit={handleChangePassword}
                  className="space-y-4 max-w-md"
                >
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="currentPassword"
                      className="text-[13px] font-semibold text-muted-foreground"
                    >
                      Current Password
                    </Label>

                    <Input
                      id="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      className="h-10 text-[14px]"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="newPassword"
                      className="text-[13px] font-semibold text-muted-foreground"
                    >
                      New Password
                    </Label>

                    <Input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(event.target.value)
                      }
                      placeholder="At least 8 characters"
                      className="h-10 text-[14px]"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="confirmPassword"
                      className="text-[13px] font-semibold text-muted-foreground"
                    >
                      Confirm New Password
                    </Label>

                    <Input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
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
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Updating Password...
                      </>
                    ) : (
                      'Update Password'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Security overview */}
            <Card className="border-border shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />

                  <CardTitle className="text-lg font-bold">
                    Active Sessions & Security
                  </CardTitle>
                </div>

                <CardDescription className="text-[13px] text-muted-foreground">
                  Review devices currently logged into your staff
                  account.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {isSecurityLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground py-4 text-[13px]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading session details...
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl border border-border bg-secondary/20 space-y-1">
                        <span className="text-[12px] font-semibold text-muted-foreground block">
                          Active Sessions
                        </span>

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
                                </div>

                                <span className="text-[11px] font-medium text-muted-foreground flex-shrink-0 ml-4">
                                  {new Date(
                                    history.timestamp,
                                  ).toLocaleString()}
                                </span>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    ) : null}

                    <div className="pt-2 border-t border-border">
                      <Button
                        variant="destructive"
                        onClick={() =>
                          logoutAllDevicesMutation.mutate()
                        }
                        disabled={
                          logoutAllDevicesMutation.isPending
                        }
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
      </div>
    </div>
  );
}
