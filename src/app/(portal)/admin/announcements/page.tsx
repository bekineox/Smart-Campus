'use client';

import { fetchWithAuth } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Clock, Megaphone, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import Topbar from '@/components/layout/topbar';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader, PageHeaderHeading, PageHeaderDescription } from '@/components/layout/page-header';
import { useToast } from '@/components/providers/toast-provider';
import { formatRelativeTime } from '@/lib/utils';

type AnnouncementAuditLog = {
  id: string;
  createdAt: string;
  metadata?: {
    message?: string;
    messagePreview?: string;
    recipients?: number;
  } | null;
  actor?: {
    name?: string | null;
    email?: string;
  } | null;
};

export default function AnnouncementsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');

  const { data: broadcastLogs = [], isLoading: isLogsLoading } = useQuery<AnnouncementAuditLog[]>({
    queryKey: ['admin-announcement-logs'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/audit-logs?action=admin.announcement.create&take=20');
      if (!res.ok) throw new Error('Failed to fetch announcement history');
      return res.json();
    },
  });

  const dispatchMutation = useMutation({
    mutationFn: async (announcementMessage: string) => {
      const res = await fetchWithAuth('/api/notifications/announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: announcementMessage }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to dispatch announcement');
      }
      return res.json();
    },
    onSuccess: (data) => {
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['admin-announcement-logs'] });
      toast.success(`Global announcement delivered to ${data.count ?? 'all'} campus users.`);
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
      <PageContainer className="space-y-6">
        <PageHeader variant="banner">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              Campus Communication
            </p>
            <PageHeaderHeading className="mt-1">Announcements</PageHeaderHeading>
            <PageHeaderDescription>
              Broadcast campus-wide operational notices to all students, department staff, and administrators.
            </PageHeaderDescription>
          </div>
        </PageHeader>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Column - Compose Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">Compose Campus Broadcast</CardTitle>
                <CardDescription>
                  Messages appear in every user&apos;s live notification feed and are recorded in the system audit trail.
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
                      placeholder="e.g., Scheduled electrical maintenance in Science Building from 14:00 to 16:00 today..."
                      className="min-h-[140px] text-sm"
                      minLength={5}
                      maxLength={500}
                      required
                    />
                    <p className="text-right text-[11px] tabular-nums text-muted-foreground">
                      {message.length}/500 characters
                    </p>
                  </div>
                  <Button
                    type="submit"
                    disabled={dispatchMutation.isPending || message.trim().length < 5}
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

          {/* Right Column - Persisted Broadcast History */}
          <div>
            <Card className="h-full py-0">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-[15px] font-semibold text-foreground">Broadcast History</h2>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Persisted campus announcements from audit logs
                </p>
              </div>
              <CardContent className="p-0">
                {isLogsLoading ? (
                  <div className="divide-y divide-border/60">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="space-y-2 p-4">
                        <div className="h-3.5 w-2/3 animate-pulse rounded bg-secondary" />
                        <div className="h-3 w-1/3 animate-pulse rounded bg-secondary" />
                      </div>
                    ))}
                  </div>
                ) : broadcastLogs.length === 0 ? (
                  <p className="px-5 py-12 text-center text-[12.5px] text-muted-foreground">
                    No announcements dispatched yet.
                  </p>
                ) : (
                  <div className="max-h-[420px] divide-y divide-border/60 overflow-y-auto">
                    {broadcastLogs.map((log) => {
                      const text =
                        log.metadata?.message ||
                        log.metadata?.messagePreview ||
                        'Campus announcement sent';
                      const recipients = log.metadata?.recipients;

                      return (
                        <div key={log.id} className="space-y-1.5 px-5 py-3.5">
                          <p className="text-[13px] font-medium leading-relaxed text-foreground">
                            {text}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {formatRelativeTime(log.createdAt)}
                            </span>
                            {typeof recipients === 'number' && (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Users className="h-3 w-3" aria-hidden="true" />
                                {recipients} recipients
                              </span>
                            )}
                            {log.actor?.name && <span>by {log.actor.name}</span>}
                          </div>
                        </div>
                      );
                    })}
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
