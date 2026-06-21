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

      <div className="p-6 max-w-3xl mx-auto space-y-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border border-border rounded-xl">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading profile details...</p>
          </div>
        ) : (
          <>
            {/* Success and Error Alerts */}
            {successMsg && (
              <div className="bg-green-500/10 text-green-600 border border-green-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
                <Check className="w-4 h-4" /> {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="bg-red-500/10 text-red-600 border border-red-500/20 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
                <X className="w-4 h-4" /> {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Avatar & Summary */}
              <Card className="lg:col-span-1 shadow-card border-border overflow-hidden flex flex-col">
                <div className="h-28 bg-gradient-to-br from-primary via-blue-600 to-indigo-800 relative">
                  <div className="absolute inset-0 bg-black/10"></div>
                </div>
                <CardContent className="pt-0 flex flex-col items-center text-center flex-1">
                  <div className="w-24 h-24 rounded-full bg-card border-4 border-card flex items-center justify-center -mt-12 shadow-lg relative z-10">
                    <div className="w-full h-full rounded-full bg-primary flex items-center justify-center text-4xl font-bold text-white">
                      {profile?.name?.charAt(0).toUpperCase() || 'A'}
                    </div>
                  </div>
                  <h2 className="text-xl font-bold text-foreground mt-4 mb-1 tracking-tight">{profile?.name}</h2>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full mb-4">
                    <ShieldAlert className="w-3.5 h-3.5" /> SYSTEM ADMINISTRATOR
                  </div>
                  
                  <div className="w-full mt-2 p-3 bg-secondary/50 rounded-lg border border-border/50">
                    <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest mb-1">Admin ID</p>
                    <p className="text-sm font-mono font-semibold text-foreground">{adminId}</p>
                  </div>

                  <div className="w-full mt-6 space-y-4 pt-6 border-t border-border">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground font-medium">Account Status</span>
                      <span className="flex items-center gap-1.5 font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div> Active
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
                  </div>
                </CardContent>
              </Card>

              {/* Right Column: Details & Edit Form */}
              <Card className="lg:col-span-2 shadow-card border-border">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 bg-secondary/20 pb-5 pt-6">
                  <div>
                    <CardTitle className="text-lg font-bold tracking-tight">Identity Management</CardTitle>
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
                <CardContent className="pt-8">
                  {isEditing ? (
                    <form onSubmit={handleSaveProfile} className="space-y-6">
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
                            <span className="text-[11px] font-medium text-muted-foreground ml-2 px-2 py-0.5 bg-secondary rounded border">Read-only</span>
                          </Label>
                          <Input
                            id="email"
                            value={profile?.email || ''}
                            disabled
                            className="h-11 bg-secondary/50 text-muted-foreground border-dashed cursor-not-allowed"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-3 pt-6 border-t border-border mt-8">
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
                        <Button type="submit" disabled={updateProfileMutation.isPending} className="h-10 px-6 font-semibold shadow-md">
                          {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                          Save Changes
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-8">
                      <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-secondary/40 transition-colors border border-transparent hover:border-border/50">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <User className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-[11px] uppercase font-bold text-muted-foreground tracking-widest mb-1">Official Full Name</p>
                          <p className="text-base font-semibold text-foreground">{profile?.name}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-secondary/40 transition-colors border border-transparent hover:border-border/50">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Mail className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-[11px] uppercase font-bold text-muted-foreground tracking-widest mb-1">System Email Address</p>
                          <p className="text-base font-semibold text-foreground">{profile?.email}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
