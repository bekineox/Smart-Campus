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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left Column: Avatar & Summary */}
              <Card className="md:col-span-1 shadow-sm border-border h-fit">
                <CardContent className="pt-8 pb-8 flex flex-col items-center text-center">
                  <div className="w-24 h-24 rounded-full bg-primary flex items-center justify-center text-4xl font-bold text-white shadow-lg shadow-primary/20 mb-4">
                    {profile?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <h2 className="text-xl font-bold text-foreground mb-1">{profile?.name}</h2>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-primary bg-primary/10 px-3 py-1 rounded-full mb-3">
                    <ShieldAlert className="w-4 h-4" /> Admin Portal
                  </div>
                  <p className="text-sm text-muted-foreground font-mono bg-secondary px-3 py-1.5 rounded-md border">
                    {adminId}
                  </p>
                </CardContent>
              </Card>

              {/* Right Column: Details & Edit Form */}
              <Card className="md:col-span-2 shadow-sm border-border">
                <CardHeader className="flex flex-row items-center justify-between border-b bg-secondary/30 pb-4 pt-5">
                  <div>
                    <CardTitle className="text-lg font-bold">Personal Information</CardTitle>
                    <CardDescription>View and manage your account details</CardDescription>
                  </div>
                  {!isEditing && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditing(true)}
                      className="h-8 text-xs font-medium"
                    >
                      <Edit2 className="w-3.5 h-3.5 mr-1.5" /> Edit Profile
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="pt-6">
                  {isEditing ? (
                    <form onSubmit={handleSaveProfile} className="space-y-5">
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="name" className="text-sm font-semibold">Full Name</Label>
                          <Input
                            id="name"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="Enter your full name"
                            className="h-10"
                            autoFocus
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="email" className="text-sm font-semibold">Email Address <span className="text-muted-foreground font-normal ml-1">(Cannot be changed)</span></Label>
                          <Input
                            id="email"
                            value={profile?.email || ''}
                            disabled
                            className="h-10 bg-secondary/50 text-muted-foreground"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-6">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setIsEditing(false);
                            setEditName(profile?.name || '');
                            setErrorMsg('');
                          }}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" disabled={updateProfileMutation.isPending}>
                          {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                          Save Changes
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-[32px_1fr] items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center">
                          <User className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-[11px] uppercase font-bold text-muted-foreground tracking-wider mb-0.5">Full Name</p>
                          <p className="text-[14px] font-semibold text-foreground">{profile?.name}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-[32px_1fr] items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center">
                          <Mail className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-[11px] uppercase font-bold text-muted-foreground tracking-wider mb-0.5">Email Address</p>
                          <p className="text-[14px] font-semibold text-foreground">{profile?.email}</p>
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
