'use client';

import { fetchWithAuth } from '@/lib/api';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Megaphone, Loader2, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

export default function AnnouncementsPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [sentAnnouncements, setSentAnnouncements] = useState<Array<{ id: number; text: string; date: string }>>([]);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, [router]);

  const dispatchMutation = useMutation({
    mutationFn: async (announcementMessage: string) => {
      const res = await fetchWithAuth('/api/notifications/announcement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: announcementMessage }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to dispatch announcement');
      }
      const json = await res.json();
      return json.data ?? json;
    },
    onSuccess: (_, variables) => {
      setSentAnnouncements((prev) => [
        { id: Date.now(), text: variables, date: new Date().toLocaleString() },
        ...prev,
      ]);
      setMessage('');
      setSuccessMsg('Global announcement dispatched successfully!');
      setTimeout(() => setSuccessMsg(''), 3500);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Error dispatching announcement');
      setTimeout(() => setErrorMsg(''), 5000);
    },
  });

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    dispatchMutation.mutate(message.trim());
  };

  if (!token) return null;

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Megaphone className="w-6 h-6 text-primary" /> Announcements
        </h1>
        <p className="text-muted-foreground mt-1">Broadcast system alerts and updates globally to all campus users.</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Compose Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Compose Global Announcement</CardTitle>
              <CardDescription>
                This message will appear immediately in the notification centers of all registered students, staff, and administrators.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDispatch} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="announcement" className="text-xs font-semibold text-muted-foreground">
                    Announcement Message
                  </Label>
                  <Textarea
                    id="announcement"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type the message to broadcast here..."
                    className="min-h-[120px] text-sm"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={dispatchMutation.isPending || !message.trim()}
                  className="w-full h-9 font-semibold text-sm flex items-center justify-center gap-1.5"
                >
                  {dispatchMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Megaphone className="w-4 h-4" />
                  )}
                  Dispatch Broadcast
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Sent Announcements History */}
        <div>
          <Card className="h-full min-h-[300px]">
            <CardHeader>
              <CardTitle className="text-lg">Session Broadcast Log</CardTitle>
              <CardDescription>Announcements dispatched during this session.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {sentAnnouncements.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-12">No announcements dispatched yet this session.</p>
              ) : (
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                  {sentAnnouncements.map((ann) => (
                    <div key={ann.id} className="p-3 bg-secondary/35 rounded-lg border text-xs space-y-1">
                      <div className="text-[10px] font-bold text-muted-foreground">{ann.date}</div>
                      <p className="text-foreground leading-relaxed font-medium">{ann.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
