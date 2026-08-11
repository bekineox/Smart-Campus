'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Loader2, Check, X, ShieldAlert,
  Key, Monitor, LogOut, Globe
} from 'lucide-react';
import { clearAuth, fetchWithAuth } from '@/lib/api';

export default function AdminProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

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
    onError: (err: any) => {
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
    onError: (err: any) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  // Fetch security info
  const { data: securityInfo, isLoading: isSecurityLoading } = useQuery({
    queryKey: ['securityInfo'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/security-info', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch security info');
      return res.json();
    },
    enabled: !!token,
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
      <Topbar title="Profile Settings" subtitle="Manage your account details and security" />

      <div className="w-full">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading profile...</p>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
            
            {/* Top Notification Alerts */}
            {successMsg && (
              <div className="mb-6 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-4 py-3 rounded-lg text-sm font-bold flex items-center gap-2">
                <Check className="w-4 h-4" /> {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="mb-6 bg-rose-500/10 text-rose-600 border border-rose-500/20 px-4 py-3 rounded-lg text-sm font-bold flex items-center gap-2">
                <X className="w-4 h-4" /> {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* LEFT COLUMN: Identity Profile Card */}
              <div className="lg:col-span-4 space-y-6">
                <Card className="shadow-sm border-border">
                  <CardContent className="pt-8 pb-6 flex flex-col items-center text-center">
                    <div className="w-24 h-24 rounded-full bg-secondary border border-border flex items-center justify-center mb-4">
                      <div className="w-full h-full rounded-full bg-primary flex items-center justify-center text-3xl font-extrabold text-primary-foreground">
                        {profile?.name?.charAt(0).toUpperCase() || 'A'}
                      </div>
                    </div>
                    
                    <h2 className="text-xl font-bold text-foreground tracking-tight mb-1">{profile?.name}</h2>
                    <p className="text-sm text-muted-foreground mb-4">{profile?.email}</p>
                    
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full mb-6">
                      <ShieldAlert className="w-3 h-3" /> SYSTEM ADMINISTRATOR
                    </div>

                    <div className="w-full space-y-3 pt-6 border-t border-border">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Admin ID</span>
                        <span className="font-mono font-medium text-foreground">{adminId}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Status</span>
                        <span className="flex items-center gap-1.5 font-medium text-emerald-600">
                          <div className="w-2 h-2 rounded-full bg-emerald-500"></div> Active
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Member Since</span>
                        <span className="font-medium text-foreground">Oct 12, 2025</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* RIGHT COLUMN: Settings Panels */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* Personal Information */}
                <Card className="shadow-sm border-border">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">Personal Information</CardTitle>
                    <CardDescription>Update your official name used across the platform.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSaveProfile} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Full Name</Label>
                          <Input id="name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email">Email Address</Label>
                          <Input id="email" value={profile?.email || ''} disabled className="bg-secondary/50 text-muted-foreground" />
                        </div>
                      </div>
                      <div className="flex justify-end pt-2">
                        <Button type="submit" disabled={updateProfileMutation.isPending}>
                          {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save Changes
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                {/* Password Change */}
                <Card className="shadow-sm border-border">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg flex items-center gap-2"><Key className="w-5 h-5 text-muted-foreground" /> Password</CardTitle>
                    <CardDescription>Ensure your account is using a long, random password to stay secure.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div className="space-y-2 max-w-md">
                        <Label htmlFor="currentPassword">Current Password</Label>
                        <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="newPassword">New Password</Label>
                          <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="confirmPassword">Confirm New Password</Label>
                          <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                        </div>
                      </div>
                      <div className="flex justify-end pt-2">
                        <Button type="submit" disabled={changePasswordMutation.isPending} variant="secondary">
                          {changePasswordMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Update Password
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>

                {/* Active Sessions */}
                <Card className="shadow-sm border-border">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg flex items-center gap-2"><Monitor className="w-5 h-5 text-muted-foreground" /> Active Sessions</CardTitle>
                    <CardDescription>Manage and log out your active sessions on other browsers and devices.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {isSecurityLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : (
                      <>
                        <div className="border border-border rounded-lg overflow-hidden">
                          {securityInfo?.loginHistory?.length > 0 ? (
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-secondary/30 border-b border-border">
                                  <th className="text-left p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">Timestamp</th>
                                  <th className="text-left p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider">IP Address</th>
                                  <th className="text-left p-3 font-medium text-muted-foreground text-xs uppercase tracking-wider hidden md:table-cell">Device</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {securityInfo.loginHistory.map((entry: any) => {
                                  const date = new Date(entry.timestamp);
                                  const timeStr = date.toLocaleDateString() + ', ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                  const deviceStr = entry.userAgent
                                    ? (entry.userAgent.includes('Windows') ? 'Windows' : entry.userAgent.includes('Mac') ? 'macOS' : entry.userAgent.includes('Linux') ? 'Linux' : entry.userAgent.includes('Android') ? 'Android' : entry.userAgent.includes('iPhone') ? 'iPhone' : 'Unknown')
                                    : 'Unknown';
                                  return (
                                    <tr key={entry.id} className="hover:bg-secondary/20 transition-colors">
                                      <td className="p-3 whitespace-nowrap">{timeStr}</td>
                                      <td className="p-3 font-mono text-xs whitespace-nowrap">{entry.ipAddress}</td>
                                      <td className="p-3 hidden md:table-cell whitespace-nowrap">
                                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                          <Globe className="w-3 h-3" /> {deviceStr}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          ) : (
                            <div className="p-6 text-center text-sm text-muted-foreground">
                              No recent sessions recorded.
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center justify-between pt-4 border-t border-border">
                          <div>
                            <p className="font-medium text-sm text-foreground">Log out of all devices</p>
                            <p className="text-xs text-muted-foreground">You will be logged out of all other active sessions.</p>
                          </div>
                          <Button
                            variant="destructive"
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
                      </>
                    )}
                  </CardContent>
                </Card>

              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
