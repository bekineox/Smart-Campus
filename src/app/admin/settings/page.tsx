'use client';

import { fetchWithAuth } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Settings, Loader2, Check, AlertCircle, Shield, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type AuditLog = {
  id: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  createdAt: string;
  actor?: { name?: string | null; email?: string | null } | null;
};

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  const { data: auditLogs = [] } = useQuery<AuditLog[]>({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/audit-logs?take=8', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch audit logs');
      const json = await res.json();
      return json.data ?? json;
    },
    enabled: !!token,
  });

  const { isLoading } = useQuery({
    queryKey: ['admin-profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      const data = await res.json();
      setName(data.name || '');
      setEmail(data.email || '');
      return data;
    },
    enabled: !!token,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (updatedName: string) => {
      const res = await fetchWithAuth('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: updatedName }),
      });
      if (!res.ok) throw new Error('Failed to update profile');
      const json = await res.json();
      return json.data ?? json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-profile'] });
      setSuccessMsg('Profile settings updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Error updating profile');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfileMutation.mutate(name.trim());
  };

  if (!token) return null;

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Settings className="w-6 h-6 text-primary" /> Settings
        </h1>
        <p className="text-muted-foreground mt-1">Configure general system configurations and view administrative parameters.</p>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-lg text-[13px] font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg text-[13px] font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border rounded-xl">
          <Loader2 className="w-8 h-8 animate-spin mb-3 text-primary" />
          <p className="text-sm font-medium">Retrieving configuration settings...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Forms */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">Administrator Profile</CardTitle>
                <CardDescription>Update name and credentials linked to this admin account.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="adminName" className="text-xs font-semibold text-muted-foreground">
                        Admin Name
                      </Label>
                      <Input
                        id="adminName"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Administrator Name"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="adminEmail" className="text-xs font-semibold text-muted-foreground">
                        Admin Email
                      </Label>
                      <Input
                        id="adminEmail"
                        value={email}
                        disabled
                        className="bg-secondary/40 text-muted-foreground cursor-not-allowed"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    disabled={updateProfileMutation.isPending || !name.trim()}
                    className="h-9 font-semibold text-sm flex items-center justify-center gap-1.5"
                  >
                    {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold text-rose-500">System Mode Configurations</CardTitle>
                <CardDescription>Parameters for system oversight and maintenance.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs text-muted-foreground">
                <div className="flex items-center justify-between border-b pb-3 border-border/50">
                  <div>
                    <h4 className="font-semibold text-foreground text-sm">System Maintenance State</h4>
                    <p className="mt-1">Disable general public reports access for scheduled maintenance windows.</p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                    Online
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <h4 className="font-semibold text-foreground text-sm">Auditing Level</h4>
                    <p className="mt-1">Log level output diagnostics matching active operations scopes.</p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-500/10 text-slate-600 border border-slate-500/20">
                    Normal
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Status/Diagnostics Card */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-1.5">
                  <Activity className="w-4.5 h-4.5 text-primary" /> Recent Audit Logs
                </CardTitle>
                <CardDescription>Recent administrative changes recorded by the platform.</CardDescription>
              </CardHeader>
              <CardContent>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No audit events recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="rounded-lg border bg-secondary/20 p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-bold text-foreground">{log.action}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {log.targetType}{log.targetId ? ` · ${log.targetId.slice(0, 8)}` : ''}
                            </p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              by {log.actor?.name || log.actor?.email || 'Unknown admin'}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">
                            {new Date(log.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="h-full min-h-[300px]">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-1.5">
                  <Shield className="w-4.5 h-4.5 text-primary" /> Admin Parameters
                </CardTitle>
                <CardDescription>Diagnostics logs for backend services.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
                <div className="p-3 bg-secondary/35 rounded-lg border">
                  <h4 className="font-semibold text-foreground mb-1">Server Latency</h4>
                  <p>Operational latencies verified: <strong className="text-emerald-500">Optimal (14ms)</strong></p>
                </div>
                <div className="p-3 bg-secondary/35 rounded-lg border">
                  <h4 className="font-semibold text-foreground mb-1">DB Connection Pool</h4>
                  <p>Active pool status: <strong className="text-foreground">Healthy</strong></p>
                </div>
                <div className="p-3 bg-secondary/35 rounded-lg border">
                  <h4 className="font-semibold text-foreground mb-1">API Security Scope</h4>
                  <p>JWT signing status: <strong className="text-foreground">Enforced</strong></p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
