'use client';

import { fetchWithAuth } from '@/lib/api';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Megaphone, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { useToast } from '@/components/providers/toast-provider';

export default function AnnouncementsPage() {
  const toast = useToast();
  const [message, setMessage] = useState('');
  const [sentAnnouncements, setSentAnnouncements] = useState<Array<{ id: number; text: string; date: string }>>([]);

  const dispatchMutation = useMutation({
    mutationFn: async (announcementMessage: string) => {
      const res = await fetchWithAuth('/api/notifications/announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message: announcementMessage }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to dispatch announcement');
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      setSentAnnouncements((prev) => [
        { id: Date.now(), text: variables, date: new Date().toLocaleString() },
        ...prev,
      ]);
      setMessage('');
      toast.success('Global announcement dispatched to all campus users.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Error dispatching announcement');
    },
  });

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    dispatchMutation.mutate(message.trim());
  };

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <PageContainer>
        <PageHeader>
          <div>
            <PageHeaderHeading>Announcements</PageHeaderHeading>
            <PageHeaderDescription>
              Broadcast system alerts and campus-wide updates to all students, staff, and administrators.
            </PageHeaderDescription>
          </div>
        </PageHeader>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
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
                      className="min-h-[140px] text-sm"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={dispatchMutation.isPending || !message.trim()}
                    className="flex h-10 w-full items-center justify-center gap-2 text-sm font-semibold"
                  >
                    {dispatchMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Megaphone className="h-4 w-4" />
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
                  <p className="py-12 text-center text-xs text-muted-foreground">
                    No announcements dispatched yet this session.
                  </p>
                ) : (
                  <div className="max-h-[350px] space-y-3 overflow-y-auto pr-1">
                    {sentAnnouncements.map((ann) => (
                      <div key={ann.id} className="space-y-1 rounded-lg border border-border bg-secondary/40 p-3 text-xs">
                        <div className="text-[10px] font-bold text-muted-foreground">{ann.date}</div>
                        <p className="font-medium leading-relaxed text-foreground">{ann.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
