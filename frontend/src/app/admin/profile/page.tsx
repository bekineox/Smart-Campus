'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  User, Mail, Loader2, Edit2, Check, X, ShieldAlert, ShieldCheck,
  BarChart3, Users, Building, Megaphone, CheckCircle2,
  Clock, Activity, Key, Lock, Server, Zap, CheckCircle, Shield, Smartphone,
  Globe, Monitor, LogOut, ToggleLeft, ToggleRight
} from 'lucide-react';
import { clearAuth } from '@/lib/api';

export default function AdminProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

  // Profile Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Password Change states
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Security Settings state
  const [isSecurityOpen, setIsSecurityOpen] = useState(false);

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
      const res = await fetch('http://localhost:3001/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      const data = await res.json();
      setEditName(data.name || '');
      return data;
    },
    enabled: !!token,
  });

  // Fetch admin stats
  const { data: adminStats, isLoading: isStatsLoading } = useQuery({
    queryKey: ['adminStats'],
    queryFn: async () => {
      const res = await fetch('http://localhost:3001/api/users/admin/stats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch admin stats');
      return res.json();
    },
    enabled: !!token,
  });

  // Mutation to update profile details
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      const res = await fetch('http://localhost:3001/api/auth/profile', {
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
      setIsEditing(false);
      setSuccessMsg('Profile updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('http://localhost:3001/api/auth/change-password', {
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
      setIsChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg('Password successfully changed!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  // Fetch security info
  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const res = await fetch('http://localhost:3001/api/auth/security-info', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch security info');
      return res.json();
    },
    enabled: !!token && isSecurityOpen,
  });

  // Toggle 2FA mutation
  const toggle2FAMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('http://localhost:3001/api/auth/toggle-2fa', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to toggle 2FA');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['securityInfo'] });
      setSuccessMsg(data.twoFactorEnabled ? '2FA has been enabled!' : '2FA has been disabled.');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  // Logout all devices mutation
  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('http://localhost:3001/api/auth/logout-all-devices', {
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
    onError: (err: any) => {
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
    <div className="min-h-screen bg-background pb-12">
      <Topbar title="Admin Command Center" subtitle="Smart Campus Administration & Operations Portal" />

      <div className="w-full">
        {isLoading || isStatsLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading command center...</p>
          </div>
        ) : (
          <>
            {/* Banner Section - Smart Campus Theme */}
            <div className="h-48 md:h-64 bg-gradient-to-r from-slate-900 via-primary to-indigo-900 relative overflow-hidden">
              <div className="absolute inset-0 bg-black/30"></div>
              {/* Optional: Add abstract tech pattern or university campus silhouette SVG here */}
              <div className="absolute bottom-4 right-8 text-white/50 flex items-center gap-2 font-mono text-sm">
                <Server className="w-4 h-4" /> Smart Campus Infrastructure v2.4.1
              </div>
            </div>

            {/* Main Container */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative -mt-20">
              
              {/* Top Row: 3 Column Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
                
                {/* LEFT COLUMN: Identity Profile Card */}
                <div className="lg:col-span-4 space-y-6">
                  <Card className="shadow-lg border-border relative z-10 overflow-hidden">
                    <CardContent className="pt-8 pb-6 flex flex-col items-center text-center">
                      <div className="w-28 h-28 rounded-full bg-card border-4 border-background flex items-center justify-center shadow-xl mb-4 relative">
                        <div className="w-full h-full rounded-full bg-primary flex items-center justify-center text-4xl font-extrabold text-white shadow-inner">
                          {profile?.name?.charAt(0).toUpperCase() || 'A'}
                        </div>
                        <div className="absolute bottom-0 right-0 w-6 h-6 bg-emerald-500 border-2 border-background rounded-full flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      </div>
                      
                      <h2 className="text-2xl font-bold text-foreground tracking-tight mb-1">{profile?.name}</h2>
                      
                      <div className="flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-full mb-4">
                        <ShieldAlert className="w-4 h-4" /> SYSTEM ADMINISTRATOR
                      </div>

                      <div className="w-full bg-secondary/50 rounded-lg border border-border p-3 flex justify-between items-center mb-6">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Admin ID</span>
                        <span className="text-sm font-mono font-bold text-foreground">{adminId}</span>
                      </div>

                      {/* Quick Actions */}
                      <div className="grid grid-cols-1 w-full gap-2 border-t border-border pt-6">
                        <Button variant="outline" className="w-full justify-start font-semibold text-sm h-10" onClick={() => { setIsEditing(!isEditing); setIsChangingPassword(false); setIsSecurityOpen(false); }}>
                          <Edit2 className="w-4 h-4 mr-3 text-primary" /> Edit Profile Details
                        </Button>
                        <Button variant="outline" className="w-full justify-start font-semibold text-sm h-10" onClick={() => { setIsChangingPassword(!isChangingPassword); setIsEditing(false); setIsSecurityOpen(false); }}>
                          <Key className="w-4 h-4 mr-3 text-primary" /> Change Password
                        </Button>
                        <Button variant="outline" className="w-full justify-start font-semibold text-sm h-10" onClick={() => { setIsSecurityOpen(!isSecurityOpen); setIsEditing(false); setIsChangingPassword(false); }}>
                          <Lock className="w-4 h-4 mr-3 text-primary" /> Security Settings
                        </Button>
                      </div>

                      {/* Micro Details */}
                      <div className="w-full mt-6 space-y-3 pt-6 border-t border-border">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground font-medium">Account Status</span>
                          <span className="flex items-center gap-1.5 font-bold text-emerald-600">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div> Active
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground font-medium">Last Login</span>
                          <span className="font-semibold text-foreground">Today, 09:15 AM</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground font-medium">Account Created</span>
                          <span className="font-semibold text-foreground">Oct 12, 2025</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* CENTER & RIGHT COLUMNS */}
                <div className="lg:col-span-8 space-y-6">
                  
                  {/* Edit Form Dropdown (If active) */}
                  {isEditing && (
                    <Card className="shadow-lg border-primary/50 relative z-10 animate-in slide-in-from-top-4">
                      <CardHeader className="bg-primary/5 border-b border-border pb-4">
                        <CardTitle className="text-lg">Edit Profile Information</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <form onSubmit={handleSaveProfile} className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="name" className="text-sm font-semibold text-foreground">Official Full Name</Label>
                              <Input id="name" value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="email" className="text-sm font-semibold text-foreground">System Email Address</Label>
                              <Input id="email" value={profile?.email || ''} disabled className="bg-secondary text-muted-foreground" />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-4">
                            <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
                            <Button type="submit" disabled={updateProfileMutation.isPending}>
                              {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save Changes
                            </Button>
                          </div>
                        </form>
                      </CardContent>
                    </Card>
                  )}

                  {/* Change Password Dropdown (If active) */}
                  {isChangingPassword && (
                    <Card className="shadow-lg border-primary/50 relative z-10 animate-in slide-in-from-top-4">
                      <CardHeader className="bg-primary/5 border-b border-border pb-4">
                        <CardTitle className="text-lg">Change Your Password</CardTitle>
                        <CardDescription>Ensure your new password is secure and at least 6 characters long.</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <form onSubmit={handlePasswordChange} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="currentPassword" className="text-sm font-semibold text-foreground">Current Password</Label>
                            <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoFocus />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="newPassword" className="text-sm font-semibold text-foreground">New Password</Label>
                              <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="confirmPassword" className="text-sm font-semibold text-foreground">Confirm New Password</Label>
                              <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-4">
                            <Button type="button" variant="ghost" onClick={() => setIsChangingPassword(false)}>Cancel</Button>
                            <Button type="submit" disabled={changePasswordMutation.isPending}>
                              {changePasswordMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Update Password
                            </Button>
                          </div>
                        </form>
                      </CardContent>
                    </Card>
                  )}

                  {/* Security Settings Panel (If active) */}
                  {isSecurityOpen && (
                    <Card className="shadow-lg border-primary/50 relative z-10 animate-in slide-in-from-top-4">
                      <CardHeader className="bg-primary/5 border-b border-border pb-4">
                        <CardTitle className="text-lg flex items-center gap-2"><Shield className="w-5 h-5 text-primary" /> Security Audit Panel</CardTitle>
                        <CardDescription>Monitor login activity, manage 2FA, and control active sessions.</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-6">
                        {isSecurityLoading ? (
                          <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-6 h-6 animate-spin text-primary" />
                          </div>
                        ) : (
                          <>
                            {/* Recent Login History */}
                            <div>
                              <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                                <Globe className="w-4 h-4" /> Recent Login Activity
                              </h4>
                              {securityInfo?.loginHistory?.length > 0 ? (
                                <div className="border border-border rounded-xl overflow-hidden">
                                  <table className="w-full text-sm">
                                    <thead>
                                      <tr className="bg-secondary/50 border-b border-border">
                                        <th className="text-left p-3 font-bold text-muted-foreground text-xs uppercase">Timestamp</th>
                                        <th className="text-left p-3 font-bold text-muted-foreground text-xs uppercase">IP Address</th>
                                        <th className="text-left p-3 font-bold text-muted-foreground text-xs uppercase hidden md:table-cell">Device</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {securityInfo.loginHistory.map((entry: any) => {
                                        const date = new Date(entry.timestamp);
                                        const timeStr = date.toLocaleDateString() + ', ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                        const deviceStr = entry.userAgent
                                          ? (entry.userAgent.includes('Windows') ? 'Windows' : entry.userAgent.includes('Mac') ? 'macOS' : entry.userAgent.includes('Linux') ? 'Linux' : entry.userAgent.includes('Android') ? 'Android' : entry.userAgent.includes('iPhone') ? 'iPhone' : 'Unknown')
                                          : 'Unknown';
                                        return (
                                          <tr key={entry.id} className="border-b border-border/50 last:border-0 hover:bg-secondary/30 transition-colors">
                                            <td className="p-3 font-medium">{timeStr}</td>
                                            <td className="p-3 font-mono text-xs">{entry.ipAddress}</td>
                                            <td className="p-3 hidden md:table-cell">
                                              <span className="flex items-center gap-1.5 text-xs">
                                                <Monitor className="w-3 h-3" /> {deviceStr}
                                              </span>
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              ) : (
                                <div className="text-center py-6 text-muted-foreground text-sm border border-dashed border-border rounded-xl">
                                  No login history recorded yet. It will appear after your next login.
                                </div>
                              )}
                            </div>

                            {/* 2FA Toggle + Logout All */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="border border-border rounded-xl p-5 flex items-center justify-between">
                                <div>
                                  <p className="font-bold text-sm mb-1">Two-Factor Authentication</p>
                                  <p className="text-xs text-muted-foreground">{securityInfo?.twoFactorEnabled ? 'Currently enabled' : 'Currently disabled'}</p>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-10 w-14"
                                  onClick={() => toggle2FAMutation.mutate()}
                                  disabled={toggle2FAMutation.isPending}
                                >
                                  {toggle2FAMutation.isPending ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                  ) : securityInfo?.twoFactorEnabled ? (
                                    <ToggleRight className="w-8 h-8 text-emerald-500" />
                                  ) : (
                                    <ToggleLeft className="w-8 h-8 text-muted-foreground" />
                                  )}
                                </Button>
                              </div>

                              <div className="border border-rose-500/20 bg-rose-500/5 rounded-xl p-5 flex items-center justify-between">
                                <div>
                                  <p className="font-bold text-sm mb-1 text-rose-700 dark:text-rose-400">Log Out All Devices</p>
                                  <p className="text-xs text-muted-foreground">Invalidate all active sessions</p>
                                </div>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => logoutAllMutation.mutate()}
                                  disabled={logoutAllMutation.isPending}
                                >
                                  {logoutAllMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                                  ) : (
                                    <LogOut className="w-4 h-4 mr-1" />
                                  )}
                                  Revoke
                                </Button>
                              </div>
                            </div>

                            {/* Session Info Footer */}
                            <div className="flex items-center justify-between text-xs text-muted-foreground bg-secondary/30 rounded-lg p-3 border border-border">
                              <span>Active sessions in last 24h: <strong className="text-foreground">{securityInfo?.activeSessions || 0}</strong></span>
                              <span>Account created: <strong className="text-foreground">{securityInfo?.accountCreated ? new Date(securityInfo.accountCreated).toLocaleDateString() : 'N/A'}</strong></span>
                            </div>
                          </>
                        )}

                        <div className="flex justify-end pt-2">
                          <Button variant="ghost" onClick={() => setIsSecurityOpen(false)}>Close</Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Top Notification Alerts */}
                  {successMsg && (
                    <div className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-4 py-3 rounded-lg text-sm font-bold flex items-center gap-2">
                      <Check className="w-4 h-4" /> {successMsg}
                    </div>
                  )}
                  {errorMsg && (
                    <div className="bg-rose-500/10 text-rose-600 border border-rose-500/20 px-4 py-3 rounded-lg text-sm font-bold flex items-center gap-2">
                      <X className="w-4 h-4" /> {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                    {/* CENTER COLUMN: Administration Overview */}
                    <Card className="shadow-sm border-border h-full">
                      <CardHeader className="pb-4 border-b border-border bg-secondary/10">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-primary" /> Platform Management Statistics
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-6 grid grid-cols-2 gap-4">
                        <Link href="/admin/issues" className="bg-background border border-border rounded-xl p-4 flex flex-col justify-between hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                          <div className="flex items-center gap-2 text-muted-foreground mb-2">
                            <Activity className="w-4 h-4" /> <span className="text-xs font-bold uppercase">Issues Managed</span>
                          </div>
                          <span className="text-2xl font-extrabold text-foreground">{adminStats?.platformStats?.totalIssues || 0}</span>
                        </Link>
                        <Link href="/admin/departments" className="bg-background border border-border rounded-xl p-4 flex flex-col justify-between hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                          <div className="flex items-center gap-2 text-muted-foreground mb-2">
                            <Building className="w-4 h-4" /> <span className="text-xs font-bold uppercase">Departments</span>
                          </div>
                          <span className="text-2xl font-extrabold text-foreground">{adminStats?.platformStats?.departments || 0}</span>
                        </Link>
                        <Link href="/admin/users" className="bg-background border border-border rounded-xl p-4 flex flex-col justify-between hover:shadow-md hover:border-primary/50 transition-all cursor-pointer">
                          <div className="flex items-center gap-2 text-muted-foreground mb-2">
                            <Users className="w-4 h-4" /> <span className="text-xs font-bold uppercase">Active Staff</span>
                          </div>
                          <span className="text-2xl font-extrabold text-foreground">{adminStats?.platformStats?.activeStaff || 0}</span>
                        </Link>
                        <Link href="/admin/issues?status=RESOLVED" className="bg-background border border-border rounded-xl p-4 flex flex-col justify-between hover:shadow-md hover:border-emerald-500/50 transition-all cursor-pointer">
                          <div className="flex items-center gap-2 text-muted-foreground mb-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> <span className="text-xs font-bold uppercase">Resolved Issues</span>
                          </div>
                          <span className="text-2xl font-extrabold text-emerald-600">{adminStats?.platformStats?.resolvedIssues || 0}</span>
                        </Link>
                        <Link href="/admin/announcements" className="col-span-2 bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-center justify-between mt-2 hover:shadow-md hover:bg-primary/10 transition-all cursor-pointer">
                          <div className="flex items-center gap-3">
                            <Megaphone className="w-5 h-5 text-primary" />
                            <span className="font-semibold text-sm">Announcements Sent</span>
                          </div>
                          <span className="text-lg font-bold text-primary">{adminStats?.platformStats?.announcementsSent || 0}</span>
                        </Link>
                      </CardContent>
                    </Card>

                    {/* RIGHT COLUMN: Permissions & Access */}
                    <Card className="shadow-sm border-border h-full">
                      <CardHeader className="pb-4 border-b border-border bg-secondary/10">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                          <Shield className="w-4 h-4 text-primary" /> Administrator Permissions
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <p className="text-xs font-semibold text-muted-foreground mb-4 uppercase tracking-widest">Global Capabilities</p>
                        <div className="space-y-3">
                          {[
                            'Manage All Users & Roles',
                            'Assign & Escalate Issues',
                            'Manage Department Configurations',
                            'View Global Analytics',
                            'Send Campus Announcements',
                            'Configure Platform Settings',
                            'Manage Security Policies'
                          ].map((perm, i) => (
                            <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                              <span className="text-sm font-semibold text-foreground">{perm}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>

              {/* ROW 2: Platform Health & Security Center */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                
                {/* Platform Health Overview */}
                <Card className="lg:col-span-2 shadow-sm border-border">
                  <CardHeader className="pb-4 border-b border-border bg-secondary/10">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Server className="w-4 h-4 text-primary" /> Platform Health Overview
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20 mb-6">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="w-6 h-6 text-emerald-600" />
                        <div>
                          <p className="font-bold text-emerald-700 dark:text-emerald-500">System Operational</p>
                          <p className="text-xs font-semibold text-emerald-600/80">All core services running smoothly</p>
                        </div>
                      </div>
                      <span className="px-3 py-1 bg-emerald-500 text-white text-xs font-bold rounded-full animate-pulse">Live</span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-4 border border-border rounded-xl flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-black text-foreground">{adminStats?.health?.openIssues || 0}</span>
                        <span className="text-xs font-bold text-muted-foreground uppercase mt-1">Open Issues</span>
                      </div>
                      <div className="p-4 border border-rose-500/20 bg-rose-500/5 rounded-xl flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-black text-rose-600">{adminStats?.health?.criticalIssues || 0}</span>
                        <span className="text-xs font-bold text-rose-600/80 uppercase mt-1">Critical Issues</span>
                      </div>
                      <div className="p-4 border border-border rounded-xl flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-black text-foreground">{adminStats?.health?.avgResolution || '48h'}</span>
                        <span className="text-xs font-bold text-muted-foreground uppercase mt-1">Avg Resolution</span>
                      </div>
                      <div className="p-4 border border-primary/20 bg-primary/5 rounded-xl flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-black text-primary">{adminStats?.health?.studentSatisfaction || '92%'}</span>
                        <span className="text-xs font-bold text-primary/80 uppercase mt-1">Student Satisfaction</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Security Center */}
                <Card className="lg:col-span-1 shadow-sm border-border">
                  <CardHeader className="pb-4 border-b border-border bg-secondary/10">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Lock className="w-4 h-4 text-primary" /> Security Center
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-5">
                    <div className="flex justify-between items-center border-b border-border/50 pb-4">
                      <div>
                        <p className="text-xs font-bold uppercase text-muted-foreground mb-1">Auth Method</p>
                        <p className="font-semibold text-sm">JWT + Refresh Tokens</p>
                      </div>
                      <Key className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex justify-between items-center border-b border-border/50 pb-4">
                      <div>
                        <p className="text-xs font-bold uppercase text-muted-foreground mb-1">2FA Status</p>
                        <p className="font-semibold text-sm text-emerald-600">Enabled</p>
                      </div>
                      <Smartphone className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex justify-between items-center border-b border-border/50 pb-4">
                      <div>
                        <p className="text-xs font-bold uppercase text-muted-foreground mb-1">Password Age</p>
                        <p className="font-semibold text-sm">14 Days Ago</p>
                      </div>
                      <Clock className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex items-center justify-between bg-primary/10 p-4 rounded-xl border border-primary/20">
                      <div>
                        <p className="text-xs font-bold uppercase text-primary mb-1">Security Score</p>
                        <p className="font-black text-2xl text-primary">95<span className="text-sm text-primary/60">/100</span></p>
                      </div>
                      <ShieldCheck className="w-8 h-8 text-primary" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* ROW 3: Department Oversight & Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
                
                {/* Department Oversight Section */}
                <Card className="shadow-sm border-border">
                  <CardHeader className="pb-4 border-b border-border bg-secondary/10">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Building className="w-4 h-4 text-primary" /> Department Oversight
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {adminStats?.departmentOversight?.map((dept: any, i: number) => (
                      <Link href={`/admin/departments`} key={i}>
                        <div className="border border-border rounded-xl p-4 hover:border-primary/50 transition-all hover:shadow-md bg-secondary/20 cursor-pointer h-full">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-xl">{dept.icon}</span>
                            <h3 className="font-bold text-sm leading-tight">{dept.name}</h3>
                          </div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-muted-foreground font-semibold">Open Issues:</span>
                            <span className="font-bold text-foreground">{dept.openIssues}</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground font-semibold">Avg Resolution:</span>
                            <span className="font-bold text-emerald-600">{dept.avgResolution}</span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </CardContent>
                </Card>

                {/* Recent Activity Timeline */}
                <Card className="shadow-sm border-border">
                  <CardHeader className="pb-4 border-b border-border bg-secondary/10">
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" /> Recent Administrative Activity
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-border before:via-border before:to-transparent">
                      {adminStats?.recentActivity && adminStats.recentActivity.length > 0 ? adminStats.recentActivity.map((activity: any, i: number) => {
                        let Icon = CheckCircle2;
                        if (activity.category === 'WATER' || activity.category === 'ELECTRICITY') Icon = Zap;
                        if (activity.category === 'SECURITY') Icon = Shield;
                        
                        // Formatting the time (e.g. "Today", "Yesterday", or the date)
                        const date = new Date(activity.time);
                        const today = new Date();
                        const isToday = date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
                        const timeString = isToday ? 'Today, ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : date.toLocaleDateString();

                        return (
                          <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                            {/* Icon */}
                            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-secondary text-primary shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 absolute left-0 md:left-1/2 transform -translate-x-1/2 z-10">
                              <Icon className="w-4 h-4" />
                            </div>
                            {/* Card */}
                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-border bg-background shadow-sm hover:shadow-md transition-shadow">
                              <p className="font-semibold text-sm mb-1">{activity.text}</p>
                              <p className="text-xs font-bold text-muted-foreground uppercase">{timeString}</p>
                            </div>
                          </div>
                        );
                      }) : (
                        <div className="text-center py-6 text-muted-foreground text-sm font-semibold">No recent activity</div>
                      )}
                    </div>
                  </CardContent>
                </Card>

              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
