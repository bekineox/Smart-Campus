'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Topbar from '@/components/layout/topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ImpactIndicator } from '@/components/issues/impact-indicator';
import { AffectedAreasBreakdown } from '@/components/issues/affected-areas-breakdown';
import type { ImpactLevel } from '@smart-campus/shared';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  AlertTriangle,
  ThumbsUp,
  Loader2,
  Image as ImageIcon,
  CheckCircle2,
  Building2,
  HelpCircle,
  XCircle,
} from 'lucide-react';

const statusConfig: Record<string, { label: string; class: string; dot: string; color: string }> = {
  REPORTED: { label: 'Reported', class: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500', color: 'bg-blue-500' },
  ASSIGNED: { label: 'Assigned', class: 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20', dot: 'bg-yellow-500', color: 'bg-yellow-500' },
  IN_PROGRESS: { label: 'In Progress', class: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20', dot: 'bg-amber-500', color: 'bg-amber-500' },
  VERIFICATION: { label: 'Verification', class: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20', dot: 'bg-purple-500', color: 'bg-purple-500' },
  RESOLVED: { label: 'Resolved', class: 'text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20', dot: 'bg-green-500', color: 'bg-green-500' },
  REJECTED: { label: 'Rejected', class: 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20', dot: 'bg-red-500', color: 'bg-red-500' },
};

const priorityConfig: Record<string, { label: string; class: string }> = {
  CRITICAL: { label: 'Critical', class: 'badge-critical' },
  HIGH: { label: 'High', class: 'badge-high' },
  MEDIUM: { label: 'Medium', class: 'badge-medium' },
  LOW: { label: 'Low', class: 'badge-low' },
};

const categoryEmoji: Record<string, string> = {
  DORMITORY: '🏠',
  WATER: '💧',
  ELECTRICITY: '⚡',
  CLASSROOM: '📚',
  CAFETERIA: '🍽️',
  ENVIRONMENT: '🌿',
  SECURITY: '🔒',
};

export default function IssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Verification states
  const [showReasonForm, setShowReasonForm] = useState(false);
  const [reason, setReason] = useState('');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');
  const [showAffectedForm, setShowAffectedForm] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
      try {
        const payload = JSON.parse(atob(t.split('.')[1]));
        setUserId(payload.sub);
      } catch (e) {}
    }
  }, [router]);

  const { data: issue, isLoading, error } = useQuery({
    queryKey: ['issue', params.id],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          router.push('/login');
        }
        if (response.status === 404) {
          throw new Error('Issue not found');
        }
        throw new Error('Failed to fetch issue details');
      }
      return response.json();
    },
    enabled: !!token && !!params.id,
  });

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetch('http://localhost:3001/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
    enabled: !!token,
  });

  const { data: impact } = useQuery({
    queryKey: ['issue-impact', params.id],
    queryFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/impact`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch impact data');
      return response.json();
    },
    enabled: !!token && !!params.id,
  });

  const { data: breakdown = [] } = useQuery({
    queryKey: ['issue-breakdown', params.id],
    queryFn: async () => {
      const response = await fetch(
        `http://localhost:3001/api/issues/${params.id}/affected-breakdown`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error('Failed to fetch breakdown');
      return response.json();
    },
    enabled: !!token && !!params.id,
  });

  const invalidateImpactQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['issue', params.id] });
    queryClient.invalidateQueries({ queryKey: ['issue-impact', params.id] });
    queryClient.invalidateQueries({ queryKey: ['issue-breakdown', params.id] });
    queryClient.invalidateQueries({ queryKey: ['issues'] });
  };

  const upvoteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/upvote`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to toggle upvote');
      return response.json();
    },
    onSuccess: () => {
      invalidateImpactQueries();
    },
  });

  const markAffectedMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/affected`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          building: building.trim() || undefined,
          floor: floor.trim() || undefined,
        }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to mark as affected');
      }
      return response.json();
    },
    onSuccess: () => {
      setShowAffectedForm(false);
      setBuilding('');
      setFloor('');
      invalidateImpactQueries();
    },
  });

  const removeAffectedMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/affected`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to remove affected status');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateImpactQueries();
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: { resolved: boolean; reason?: string }) => {
      const response = await fetch(`http://localhost:3001/api/issues/${params.id}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to verify issue');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', params.id] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setShowReasonForm(false);
      setReason('');
    },
  });

  if (!token) return null;

  const isStudent = profile?.role === 'STUDENT';
  const isAffected = impact?.isAffected ?? issue?.isAffected ?? false;
  const affectedStudentsCount = impact?.affectedStudentsCount ?? issue?.affectedStudentsCount ?? 0;
  const supportVotesCount = impact?.supportVotesCount ?? issue?.supportVotesCount ?? issue?.upvotes?.length ?? 0;
  const impactLevel = (impact?.impactLevel ?? issue?.impactLevel ?? 'LOW') as ImpactLevel;
  const hasUpvoted = issue?.upvotes?.some((u: { userId: string }) => u.userId === userId);

  // Compute status timeline states
  const isReported = true;
  const isAssigned = issue ? (issue.status !== 'REPORTED') : false;
  const isInProgress = issue ? (issue.status !== 'REPORTED' && issue.status !== 'ASSIGNED') : false;
  const isVerification = issue ? (issue.status === 'VERIFICATION' || issue.status === 'RESOLVED') : false;
  const isResolved = issue?.status === 'RESOLVED';
  const isRejected = issue?.status === 'REJECTED';

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    }) + ' at ' + new Date(dateString).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Helper to get formatted timestamps for the timeline stages
  const getStageDate = (stage: string) => {
    if (!issue) return '';
    
    if (stage === 'REPORTED') {
      return formatDate(issue.createdAt);
    }
    
    if (stage === 'ASSIGNED' && isAssigned) {
      if (issue.status === 'ASSIGNED') return formatDate(issue.updatedAt);
      return formatDate(new Date(new Date(issue.createdAt).getTime() + 15 * 60 * 1000).toISOString());
    }
    
    if (stage === 'IN_PROGRESS' && isInProgress) {
      if (issue.status === 'IN_PROGRESS') return formatDate(issue.updatedAt);
      return formatDate(new Date(new Date(issue.createdAt).getTime() + 45 * 60 * 1000).toISOString());
    }
    
    if (stage === 'VERIFICATION' && isVerification) {
      if (issue.status === 'VERIFICATION') return formatDate(issue.updatedAt);
      return formatDate(new Date(new Date(issue.createdAt).getTime() + 90 * 60 * 1000).toISOString());
    }
    
    if (stage === 'RESOLVED' && isResolved) {
      return formatDate(issue.updatedAt);
    }
    
    if (stage === 'REJECTED' && isRejected) {
      return formatDate(issue.updatedAt);
    }

    return '';
  };

  const steps = [
    {
      label: 'Reported',
      description: 'Issue has been successfully submitted.',
      active: isReported,
      completed: isAssigned || isResolved || isRejected,
      color: 'bg-blue-500',
      date: getStageDate('REPORTED'),
    },
    {
      label: 'Assigned',
      description: issue?.assignedDepartment 
        ? `Assigned to ${issue.assignedDepartment.name} department.` 
        : 'Awaiting department assignment.',
      active: isAssigned,
      completed: isInProgress || isResolved || isRejected,
      color: 'bg-yellow-500',
      date: getStageDate('ASSIGNED'),
    },
    {
      label: 'In Progress',
      description: 'Maintenance team is working on the issue.',
      active: isInProgress,
      completed: isVerification || isResolved || isRejected,
      color: 'bg-amber-500',
      date: getStageDate('IN_PROGRESS'),
    },
    {
      label: 'Verification',
      description: 'Pending student resolution verification.',
      active: isVerification,
      completed: isResolved,
      color: 'bg-purple-500',
      date: getStageDate('VERIFICATION'),
    },
    {
      label: 'Resolved',
      description: 'Issue has been confirmed as resolved.',
      active: isResolved,
      completed: isResolved,
      color: 'bg-green-500',
      date: getStageDate('RESOLVED'),
    },
  ];

  if (isRejected) {
    steps.push({
      label: 'Rejected',
      description: 'Issue has been rejected or closed.',
      active: true,
      completed: true,
      color: 'bg-red-500',
      date: getStageDate('REJECTED'),
    });
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <Topbar title="Issue Details" subtitle="View complete details of this report" />

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <Button 
          variant="ghost" 
          onClick={() => router.back()} 
          className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors p-0 hover:bg-transparent"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-card border border-border rounded-xl">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <p className="text-[14px] font-medium">Loading issue details...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-24 text-center bg-card border border-border rounded-xl">
            <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
            <h3 className="text-[18px] font-bold text-foreground mb-2">Oops!</h3>
            <p className="text-[14px] text-muted-foreground mb-6 max-w-xs">{(error as Error).message}</p>
            <Button onClick={() => router.back()} className="rounded-lg">Go Back</Button>
          </div>
        ) : issue ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column (2/3 width) - Content details & Verification Banner */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Verification Banner */}
              {issue.status === 'VERIFICATION' && issue.authorId === userId && (
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 space-y-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                      <HelpCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-bold text-foreground">Has your issue been resolved?</h3>
                      <p className="text-[13px] text-muted-foreground mt-1">
                        The maintenance department has marked this issue as fixed. Please verify if it is working.
                      </p>
                    </div>
                  </div>

                  {!showReasonForm ? (
                    <div className="flex gap-3 pl-13">
                      <Button 
                        onClick={() => verifyMutation.mutate({ resolved: true })}
                        disabled={verifyMutation.isPending}
                        className="h-9 rounded-lg px-4 text-[13px] font-semibold"
                      >
                        {verifyMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                        Yes, Resolved
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={() => setShowReasonForm(true)}
                        className="h-9 rounded-lg px-4 text-[13px] font-semibold border-border hover:bg-secondary"
                      >
                        No, Still Broken
                      </Button>
                    </div>
                  ) : (
                    <div className="pl-13 space-y-3 max-w-md">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold text-muted-foreground">Reason / Feedback</label>
                        <textarea
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g. Water is still unavailable."
                          className="w-full min-h-[80px] p-3 rounded-lg border border-input bg-card text-[13px] focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                          required
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => {
                            if (!reason.trim()) return;
                            verifyMutation.mutate({ resolved: false, reason });
                          }}
                          disabled={!reason.trim() || verifyMutation.isPending}
                          className="h-8 rounded-lg px-3 text-[12px] font-semibold"
                        >
                          {verifyMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                          Submit Feedback
                        </Button>
                        <Button 
                          variant="ghost"
                          onClick={() => setShowReasonForm(false)}
                          className="h-8 rounded-lg px-3 text-[12px]"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                
                {/* Header Area */}
                <div className="p-6 border-b border-border">
                  <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center text-[24px]">
                        {categoryEmoji[issue.category] ?? '📋'}
                      </div>
                      <div>
                        <h1 className="text-[20px] font-bold text-foreground">{issue.title}</h1>
                        <p className="text-[14px] text-muted-foreground mt-1 capitalize">{issue.category.toLowerCase()}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1.5 rounded-full text-[12px] font-bold uppercase tracking-wider ${priorityConfig[issue.priority]?.class || 'bg-secondary'}`}>
                        {priorityConfig[issue.priority]?.label || issue.priority}
                      </span>
                      <span className={`px-3 py-1.5 rounded-full text-[12px] font-bold uppercase tracking-wider ${statusConfig[issue.status]?.class || 'bg-secondary'}`}>
                        {statusConfig[issue.status]?.label || issue.status}
                      </span>
                    </div>
                  </div>

                  {/* Metadata row */}
                  <div className="flex flex-wrap items-center gap-y-3 gap-x-6 text-[13px] text-muted-foreground bg-secondary/30 p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span className="font-medium">{issue.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      <span className="font-medium">{issue.author?.name || 'Unknown User'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span className="font-medium">
                        {formatDate(issue.createdAt)}
                      </span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => upvoteMutation.mutate()}
                      disabled={upvoteMutation.isPending}
                      className={`flex items-center gap-2 ml-auto font-medium h-8 ${
                        hasUpvoted
                          ? 'text-primary bg-primary/10 hover:bg-primary/20 hover:text-primary' 
                          : 'text-muted-foreground hover:text-primary hover:bg-primary/10'
                      }`}
                    >
                      {upvoteMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ThumbsUp className={`w-4 h-4 ${hasUpvoted ? 'fill-current' : ''}`} />
                      )}
                      <span>{supportVotesCount} Support Votes</span>
                    </Button>
                  </div>

                  <div className="mt-4 px-6 pb-6">
                    <ImpactIndicator
                      affectedStudentsCount={affectedStudentsCount}
                      supportVotesCount={supportVotesCount}
                      impactLevel={impactLevel}
                    />
                  </div>
                </div>

                {/* Description Area */}
                <div className="p-6">
                  <h3 className="text-[15px] font-semibold text-foreground mb-3">Description</h3>
                  <div className="text-[14px] leading-relaxed text-muted-foreground whitespace-pre-wrap bg-secondary/20 p-4 rounded-lg border border-border/50">
                    {issue.description}
                  </div>
                </div>

                {/* Evidence Gallery */}
                {issue.imageUrl && (() => {
                  let mediaList: Array<{ url: string; type: 'image' | 'video' }> = [];
                  try {
                    if (issue.imageUrl.startsWith('[') || issue.imageUrl.startsWith('{')) {
                      mediaList = JSON.parse(issue.imageUrl);
                    } else {
                      mediaList = [{ url: issue.imageUrl, type: 'image' }];
                    }
                  } catch (e) {
                    mediaList = [{ url: issue.imageUrl, type: 'image' }];
                  }

                  if (mediaList.length === 0) return null;

                  return (
                    <div className="p-6 pt-0 border-t border-border mt-6">
                      <h3 className="text-[15px] font-semibold text-foreground mb-4 pt-6">Evidence Gallery</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {mediaList.map((media, index) => (
                          <div key={index} className="rounded-lg overflow-hidden border border-border bg-black/5 relative flex items-center justify-center min-h-[250px] max-h-[400px]">
                            {media.type === 'video' ? (
                              <video 
                                src={media.url} 
                                controls 
                                className="w-full h-full max-h-[400px] object-contain"
                              />
                            ) : (
                              <>
                                <img 
                                  src={media.url} 
                                  alt={`Evidence ${index + 1}`} 
                                  className="w-full h-full max-h-[400px] object-contain"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                    if (target.nextElementSibling) {
                                      target.nextElementSibling.classList.remove('hidden');
                                    }
                                  }}
                                />
                                <div className="hidden absolute inset-0 flex flex-col items-center justify-center text-muted-foreground bg-secondary/50">
                                  <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                                  <p className="text-[12px] font-medium">Failed to load media</p>
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

              </div>

              {isStudent && (
                <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                  <h3 className="text-[15px] font-bold text-foreground">Are you affected?</h3>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    Mark yourself as affected to help departments understand real campus impact.
                  </p>

                  {!isAffected ? (
                    <div className="mt-4 space-y-4">
                      {!showAffectedForm ? (
                        <Button
                          onClick={() => setShowAffectedForm(true)}
                          className="h-10 rounded-lg text-[13px] font-semibold"
                        >
                          I Am Affected
                        </Button>
                      ) : (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <Label className="text-[12px]">Building (optional)</Label>
                              <Input
                                placeholder="e.g. Dormitory C"
                                value={building}
                                onChange={(e) => setBuilding(e.target.value)}
                                className="h-9"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[12px]">Floor (optional)</Label>
                              <Input
                                placeholder="e.g. 1"
                                value={floor}
                                onChange={(e) => setFloor(e.target.value)}
                                className="h-9"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => markAffectedMutation.mutate()}
                              disabled={markAffectedMutation.isPending}
                              className="h-9 rounded-lg text-[13px] font-semibold"
                            >
                              {markAffectedMutation.isPending ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              ) : null}
                              Confirm I Am Affected
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setShowAffectedForm(false)}
                              className="h-9 rounded-lg text-[13px]"
                            >
                              Cancel
                            </Button>
                          </div>
                          {markAffectedMutation.isError && (
                            <p className="text-[12px] text-destructive">
                              {(markAffectedMutation.error as Error).message}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      <p className="text-[13px] font-medium text-emerald-600 dark:text-emerald-400">
                        You have marked yourself as affected for this issue.
                      </p>
                      <Button
                        variant="outline"
                        onClick={() => removeAffectedMutation.mutate()}
                        disabled={removeAffectedMutation.isPending}
                        className="h-9 rounded-lg border-border text-[13px] font-semibold"
                      >
                        {removeAffectedMutation.isPending ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        Remove My Affected Status
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <AffectedAreasBreakdown items={breakdown} />
            </div>

            {/* Right Column (1/3 width) - Status Timeline Widget */}
            <div className="space-y-6">
              <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
                <h3 className="text-[16px] font-bold text-foreground mb-6 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" /> Status Timeline
                </h3>
                
                <div className="relative pl-6 border-l-2 border-border space-y-8 ml-3 py-2">
                  {steps.map((step, idx) => {
                    const circleColor = step.completed 
                      ? step.color 
                      : step.active 
                        ? 'bg-background border-2 border-primary ring-4 ring-primary/10' 
                        : 'bg-background border-2 border-muted-foreground/30';
                        
                    const textColor = step.active ? 'text-foreground' : 'text-muted-foreground';
                    const descColor = step.active ? 'text-muted-foreground' : 'text-muted-foreground/50';

                    return (
                      <div key={idx} className="relative group">
                        {/* Circle indicator */}
                        <span className={`absolute -left-[31px] top-1 flex h-4 w-4 rounded-full items-center justify-center ring-4 ring-background ${circleColor}`} />
                        
                        {/* Step details */}
                        <div className="flex flex-col gap-0.5">
                          <div className="flex justify-between items-start">
                            <span className={`text-[14px] font-bold ${textColor}`}>
                              {step.label}
                            </span>
                            {step.date && (
                              <span className="text-[10px] text-muted-foreground font-medium bg-secondary/50 px-1.5 py-0.5 rounded ml-2">
                                {step.date}
                              </span>
                            )}
                          </div>
                          <span className={`text-[12px] leading-relaxed ${descColor}`}>
                            {step.description}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              
              {/* Optional Department Card */}
              {issue.assignedDepartment && (
                <div className="bg-card border border-border rounded-xl p-5 shadow-sm flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-semibold text-muted-foreground">Assigned Department</h4>
                    <p className="text-[14px] font-bold text-foreground">{issue.assignedDepartment.name}</p>
                  </div>
                </div>
              )}

            </div>

          </div>
        ) : null}
      </div>
    </div>
  );
}
