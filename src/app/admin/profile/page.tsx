'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Loader2, Check, X, ShieldAlert,
  Key, Monitor, LogOut, Globe, User
} from 'lucide-react';
import { clearAuth, fetchWithAuth } from '@/lib/api';
import { cn } from '@/lib/utils';
import { formatIssueTicketId } from '@/lib/design-system';

interface SettingsCardProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
}

interface LoginHistoryEntry {
  id: string;
  ipAddress: string;
  userAgent: string | null;
  timestamp: string | Date;
}

interface SecurityInfoResponse {
  accountCreated?: string | Date;
  lastPasswordChange?: string | Date;
  activeSessions: number;
  loginHistory: LoginHistoryEntry[];
}

// Helper for Settings Cards
const SettingsCard = ({ title, description, children, footer, onSubmit }: SettingsCardProps) => (
  <form onSubmit={onSubmit} className="border border-border/60 rounded-xl overflow-hidden shadow-sm bg-card mb-8">
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h3 className="text-lg font-semibold tracking-tight text-foreground">{title}</h3>
        {description && <p className="text-[14px] text-muted-foreground mt-1">{description}</p>}
      </div>
      {children}
    </div>
    {footer && (
      <div className="px-6 md:px-8 py-3 bg-secondary/30 border-t border-border/60 flex items-center justify-between">
        <p className="text-[13px] text-muted-foreground">Please use 32 characters at maximum.</p>
        {footer}
      </div>
    )}
  </form>
);

export default function AdminProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  
  // Navigation State
  const [activeTab, setActiveTab] = useState<'general' | 'security' | 'sessions'>('general');

  // Profile Edit states
  const [editName, setEditName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      const data = await res.json();
      setEditName(data.name || '');
      return data;
    },
    enabled: !!token,
  });

  // Mutation to update profile details
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      const res = await fetchWithAuth('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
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
      setSuccessMsg('Profile updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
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
      setSuccessMsg('Password successfully changed. Please sign in again.');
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

  // Fetch security info
  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery<SecurityInfoResponse>({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/security-info', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch security info');
      return res.json();
    },
    enabled: !!token && activeTab === 'sessions',
  });

  // Logout all devices mutation
  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      const res = await fetchWithAuth('/api/auth/logout-all-devices', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to logout all devices');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['securityInfo'] });
      setSuccessMsg('All sessions have been invalidated. You will need to sign in again.');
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

  if (!token) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      setErrorMsg('Name cannot be empty.');
      return;
    }
    updateProfileMutation.mutate({
      name: editName.trim(),
    });
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg('Please fill in all password fields.');
      setTimeout(() => setErrorMsg(''), 5000);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match.');
      setTimeout(() => setErrorMsg(''), 5000);
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      setTimeout(() => setErrorMsg(''), 5000);
      return;
    }
    changePasswordMutation.mutate();
  };

  const adminId = profile?.id ? `ADM-${profile.id.slice(0, 8).toUpperCase()}` : 'ADM-00000000';

  return (
    <div className="min-h-screen bg-background">
      <Topbar title="Settings" subtitle="Manage your account settings and preferences" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Top Notification Alerts */}
        {successMsg && (
          <div className="mb-8 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
            <Check className="w-4 h-4" /> {successMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-8 bg-rose-500/10 text-rose-600 border border-rose-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
            <X className="w-4 h-4" /> {errorMsg}
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading settings...</p>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row gap-10">
            
            {/* LEFT SIDEBAR NAVIGATION */}
            <aside className="w-full md:w-64 shrink-0">
              <nav className="flex md:flex-col gap-1 overflow-x-auto pb-4 md:pb-0">
                <button
                  onClick={() => setActiveTab('general')}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-md transition-colors whitespace-nowrap",
                    activeTab === 'general' ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  <User className="w-4 h-4" /> General
                </button>
                <button
                  onClick={() => setActiveTab('security')}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-md transition-colors whitespace-nowrap",
                    activeTab === 'security' ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  <Key className="w-4 h-4" /> Security
                </button>
                <button
                  onClick={() => setActiveTab('sessions')}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 text-[14px] font-medium rounded-md transition-colors whitespace-nowrap",
                    activeTab === 'sessions' ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  <Monitor className="w-4 h-4" /> Active Sessions
                </button>
              </nav>
            </aside>

            {/* RIGHT CONTENT AREA */}
            <main className="flex-1 max-w-3xl min-w-0">
              
              {activeTab === 'general' && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                  
                  {/* Display Name Setting */}
                  <SettingsCard
                    title="Display Name"
                    description="This is your official name on the Smart Campus platform."
                    onSubmit={handleSaveProfile}
                    footer={
                      <Button type="submit" size="sm" disabled={updateProfileMutation.isPending}>
                        {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save
                      </Button>
                    }
                  >
                    <div className="max-w-md">
                      <Input 
                        id="name" 
                        value={editName} 
                        onChange={(e) => setEditName(e.target.value)} 
                        className="max-w-md"
                      />
                    </div>
                  </SettingsCard>

                  {/* Email Setting (Read-only) */}
                  <div className="border border-border/60 rounded-xl overflow-hidden shadow-sm bg-card mb-8">
                    <div className="p-6 md:p-8 space-y-6">
                      <div>
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">Email Address</h3>
                        <p className="text-[14px] text-muted-foreground mt-1">The primary email associated with your account.</p>
                      </div>
                      <div className="max-w-md">
                        <Input 
                          id="email" 
                          value={profile?.email || ''} 
                          disabled 
                          className="bg-secondary/50 text-muted-foreground cursor-not-allowed"
                        />
                      </div>
                    </div>
                    <div className="px-6 md:px-8 py-3 bg-secondary/30 border-t border-border/60 flex items-center justify-between">
                      <p className="text-[13px] text-muted-foreground">To change your email, contact IT Support.</p>
                    </div>
                  </div>

                  {/* Account Overview (Modernized) */}
                  <div className="border border-border/60 rounded-xl overflow-hidden shadow-sm bg-card mb-8">
                    <div className="p-6 md:p-8 space-y-6">
                      <div>
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">Account Overview</h3>
                        <p className="text-[14px] text-muted-foreground mt-1">Read-only details about your administrator profile.</p>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Avatar</p>
                          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg shadow-sm">
                            {profile?.name?.charAt(0).toUpperCase() || 'A'}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Role</p>
                          <div className="flex items-center gap-1.5 text-[13px] font-medium">
                            <ShieldAlert className="w-4 h-4 text-primary" /> System Administrator
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Admin ID</p>
                          <p className="text-[14px] font-mono font-medium">{adminId}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Status</p>
                          <div className="flex items-center gap-2 text-[14px] font-medium text-emerald-600">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div> Active
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {activeTab === 'security' && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                  
                  {/* Password Change Setting */}
                  <form onSubmit={handlePasswordChange} className="border border-border/60 rounded-xl overflow-hidden shadow-sm bg-card mb-8">
                    <div className="p-6 md:p-8 space-y-6">
                      <div>
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">Change Password</h3>
                        <p className="text-[14px] text-muted-foreground mt-1">Ensure your account is using a long, random password to stay secure.</p>
                      </div>
                      
                      <div className="space-y-4 max-w-md">
                        <div className="space-y-2">
                          <Label htmlFor="currentPassword">Current Password</Label>
                          <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="newPassword">New Password</Label>
                          <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="confirmPassword">Confirm New Password</Label>
                          <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                        </div>
                      </div>
                    </div>
                    
                    <div className="px-6 md:px-8 py-3 bg-secondary/30 border-t border-border/60 flex items-center justify-between">
                      <p className="text-[13px] text-muted-foreground">Passwords must be at least 6 characters.</p>
                      <Button type="submit" size="sm" disabled={changePasswordMutation.isPending}>
                        {changePasswordMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Update Password
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'sessions' && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                  
                  <div className="border border-border/60 rounded-xl overflow-hidden shadow-sm bg-card mb-8">
                    <div className="p-6 md:p-8 space-y-6">
                      <div>
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">Active Sessions</h3>
                        <p className="text-[14px] text-muted-foreground mt-1">Devices that have logged into your account. If you recognize a device, you don't need to do anything.</p>
                      </div>

                      {isSecurityLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                        </div>
                      ) : (
                        <div className="border border-border/60 rounded-lg overflow-hidden">
                          {(securityInfo?.loginHistory?.length ?? 0) > 0 ? (
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-secondary/40 border-b border-border/60">
                                  <th className="text-left p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Device</th>
                                  <th className="text-left p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">IP Address</th>
                                  <th className="text-right p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Last Active</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border/60">
                                {securityInfo?.loginHistory.map((entry) => {
                                  const date = new Date(entry.timestamp);
                                  const timeStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                  const deviceStr = entry.userAgent
                                    ? (entry.userAgent.includes('Windows') ? 'Windows' : entry.userAgent.includes('Mac') ? 'macOS' : entry.userAgent.includes('Linux') ? 'Linux' : entry.userAgent.includes('Android') ? 'Android' : entry.userAgent.includes('iPhone') ? 'iPhone' : 'Unknown Device')
                                    : 'Unknown Device';
                                  
                                  return (
                                    <tr key={entry.id} className="hover:bg-secondary/20 transition-colors">
                                      <td className="p-4">
                                        <div className="flex items-center gap-3">
                                          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
                                            <Globe className="w-4 h-4" />
                                          </div>
                                          <div>
                                            <p className="font-medium text-[14px]">{deviceStr}</p>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="p-4 font-mono text-xs text-muted-foreground">{entry.ipAddress}</td>
                                      <td className="p-4 text-right text-[13px] text-muted-foreground">{timeStr}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          ) : (
                            <div className="p-8 text-center text-[14px] text-muted-foreground">
                              No recent sessions recorded.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="px-6 md:px-8 py-3 bg-rose-500/5 border-t border-rose-500/10 flex items-center justify-between">
                      <p className="text-[13px] text-rose-600/80">Log out of all other active sessions.</p>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => logoutAllMutation.mutate()}
                        disabled={logoutAllMutation.isPending}
                      >
                        {logoutAllMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <LogOut className="w-4 h-4 mr-2" />
                        )}
                        Log out all
                      </Button>
                    </div>
                  </div>
                </div>
              )}

            </main>
          </div>
        )}
      </div>
    </div>
  );
}
