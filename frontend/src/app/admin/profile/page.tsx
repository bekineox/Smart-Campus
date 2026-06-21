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
  User,
  Mail,
  Loader2,
  Edit2,
  Check,
  X,
  ShieldAlert,
} from 'lucide-react';

export default function AdminProfilePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);

  // Profile Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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

  const adminId = profile?.id ? `ADM-${profile.id.slice(0, 8).toUpperCase()}` : 'ADM-00000000';

  return (
    <div className="min-h-screen bg-background pb-12">
      <Topbar title="Admin Profile" subtitle="Manage your administrator account details." />

      <div className="w-full">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading profile details...</p>
          </div>
        ) : (
          <>
            {/* Banner Section */}
            <div className="h-48 md:h-64 bg-gradient-to-r from-blue-700 via-indigo-800 to-primary relative overflow-hidden">
              <div className="absolute inset-0 bg-black/20"></div>
            </div>

            {/* Profile Header Container */}
            <div className="max-w-7xl mx-auto px-6 lg:px-8 relative">
              {/* Avatar & Basic Info */}
              <div className="flex flex-col md:flex-row md:items-end gap-6 -mt-16 md:-mt-20 mb-8 relative z-10">
                <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-card border-4 border-background flex items-center justify-center shadow-xl flex-shrink-0">
                  <div className="w-full h-full rounded-full bg-primary flex items-center justify-center text-5xl font-bold text-white shadow-inner">
                    {profile?.name?.charAt(0).toUpperCase() || 'A'}
                  </div>
                </div>
                <div className="flex-1 pb-2 md:pb-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{profile?.name}</h1>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full">
                          <ShieldAlert className="w-4 h-4" /> System Administrator
                        </span>
                        <span className="text-sm font-mono font-medium text-muted-foreground bg-secondary px-3 py-1 rounded-md border border-border">
                          ID: {adminId}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Alerts */}
              {successMsg && (
                <div className="mb-6 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2 max-w-3xl">
                  <Check className="w-4 h-4" /> {successMsg}
                </div>
              )}
              {errorMsg && (
                <div className="mb-6 bg-rose-500/10 text-rose-600 border border-rose-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2 max-w-3xl">
                  <X className="w-4 h-4" /> {errorMsg}
                </div>
              )}

              {/* Main Content Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                
                {/* Left Sidebar (Status & Quick Stats) */}
                <div className="md:col-span-4 lg:col-span-3 space-y-6">
                  <Card className="shadow-sm border-border">
                    <CardHeader className="pb-3 border-b border-border/50 bg-secondary/30">
                      <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Security Status</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 space-y-4">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground font-medium">Account Status</span>
                        <span className="flex items-center gap-1.5 font-bold text-emerald-600">
                          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div> Active
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground font-medium">Security Level</span>
                        <span className="font-bold text-primary">Level 5 (Max)</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground font-medium">Authentication</span>
                        <span className="font-bold text-slate-600 dark:text-slate-400">JWT Secured</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Content (Identity Management) */}
                <div className="md:col-span-8 lg:col-span-9">
                  <Card className="shadow-sm border-border">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 bg-secondary/10 pb-5 pt-6">
                      <div>
                        <CardTitle className="text-xl font-bold tracking-tight">Identity Management</CardTitle>
                        <CardDescription className="mt-1">View and manage your administrative credentials.</CardDescription>
                      </div>
                      {!isEditing && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsEditing(true)}
                          className="h-9 px-4 text-xs font-semibold shadow-sm hover:bg-primary hover:text-primary-foreground transition-all"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-2" /> Edit Profile
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="pt-6">
                      {isEditing ? (
                        <form onSubmit={handleSaveProfile} className="space-y-6 max-w-2xl">
                          <div className="space-y-5">
                            <div className="space-y-2">
                              <Label htmlFor="name" className="text-sm font-semibold text-foreground">Official Full Name</Label>
                              <Input
                                id="name"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                placeholder="Enter your official administrator name"
                                className="h-11 shadow-sm bg-background transition-all focus-visible:ring-primary"
                                autoFocus
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="email" className="text-sm font-semibold text-foreground">
                                System Email Address 
                                <span className="text-[11px] font-medium text-muted-foreground ml-2 px-2 py-0.5 bg-secondary rounded border border-border/60">Read-only</span>
                              </Label>
                              <Input
                                id="email"
                                value={profile?.email || ''}
                                disabled
                                className="h-11 bg-secondary/50 text-muted-foreground border-dashed cursor-not-allowed"
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-3 pt-6 border-t border-border mt-8">
                            <Button type="submit" disabled={updateProfileMutation.isPending} className="h-10 px-6 font-semibold shadow-md">
                              {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                              Save Changes
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              className="h-10 px-6 font-semibold"
                              onClick={() => {
                                setIsEditing(false);
                                setEditName(profile?.name || '');
                                setErrorMsg('');
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <div className="space-y-4 max-w-2xl">
                          <div className="flex flex-col gap-1.5 p-5 rounded-xl border border-border/50 bg-secondary/20 hover:bg-secondary/40 transition-colors">
                            <p className="text-[11px] uppercase font-bold text-muted-foreground tracking-widest">Official Full Name</p>
                            <div className="flex items-center gap-3">
                              <User className="w-5 h-5 text-primary opacity-80" />
                              <p className="text-lg font-semibold text-foreground leading-none mt-0.5">{profile?.name}</p>
                            </div>
                          </div>
                          
                          <div className="flex flex-col gap-1.5 p-5 rounded-xl border border-border/50 bg-secondary/20 hover:bg-secondary/40 transition-colors">
                            <p className="text-[11px] uppercase font-bold text-muted-foreground tracking-widest">System Email Address</p>
                            <div className="flex items-center gap-3">
                              <Mail className="w-5 h-5 text-primary opacity-80" />
                              <p className="text-lg font-semibold text-foreground leading-none mt-0.5">{profile?.email}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
