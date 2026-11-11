
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { Loader2, ThumbsUp, MapPin, Users, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthToken, getUserIdFromToken } from '@/lib/use-auth-token';
import { fetchWithAuth } from '@/lib/api';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { IssueDetail } from '@/features/issues/components/detail/IssueDetail';
import { useIssueComments } from '@/features/issues/hooks/use-issue-comments';

// Student specific components
import { VerificationBanner } from './components/VerificationBanner';
import { AffectedStatus } from './components/AffectedStatus';
import { AffectedAreasBreakdown } from '@/features/issues/components/affected-areas-breakdown';

export default function IssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const token = useAuthToken();
  const userId = useMemo(() => getUserIdFromToken(token), [token]);
  const queryClient = useQueryClient();

  const issueId = typeof params.id === 'string' ? params.id : '';

  useEffect(() => {
    if (token === null) {
      router.push('/login');
    }
  }, [router, token]);

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const res = await fetchWithAuth('/api/auth/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return res.json();
    },
    enabled: !!token,
  });

  const { data: issue, isLoading: issueLoading, error } = useQuery({
    queryKey: ['issue', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch issue');
      return response.json();
    },
    enabled: Boolean(token && issueId),
  });

  const { data: impact } = useQuery({
    queryKey: ['issue-impact', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/impact`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch impact info');
      return response.json();
    },
    enabled: Boolean(token && issueId),
  });

  const { data: breakdown = [] } = useQuery({
    queryKey: ['issue-breakdown', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/affected-breakdown`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch breakdown');
      return response.json();
    },
    enabled: Boolean(token && issueId),
  });

  const { data: workLogs = [] } = useQuery({
    queryKey: ['work-logs', issueId],
    queryFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/work-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch work logs');
      return response.json();
    },
    enabled: Boolean(token && issueId),
  });

  const upvoteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to upvote');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issue-impact', issueId] });
    },
  });

  const {
    comments,
    sendMutation,
    deleteMutation,
    typingUsers,
    notifyTyping,
  } = useIssueComments({
    issueId,
    token,
    userId: userId ?? '',
    userRole: profile?.role ?? 'STUDENT',
    userName: profile?.name ?? 'Student',
  });

  if (!token) return null;

  if (issueLoading || profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="text-center">
          <p className="text-lg font-semibold text-destructive">Error</p>
          <p className="text-muted-foreground mt-2">{(error as Error).message}</p>
          <Button onClick={() => router.push('/student/issues')} className="mt-4">
            Back to Issues
          </Button>
        </div>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground">Issue not found</p>
          <Button onClick={() => router.push('/student/issues')} className="mt-4">
            Back to Issues
          </Button>
        </div>
      </div>
    );
  }

  const isStudent = profile?.role === 'STUDENT';
  const isAffected = impact?.isAffected ?? issue?.isAffected ?? false;
  const affectedStudentsCount = impact?.affectedStudentsCount ?? issue?.affectedStudentsCount ?? 0;
  const supportVotesCount = impact?.supportVotesCount ?? issue?.supportVotesCount ?? issue?.upvotes?.length ?? 0;
  const hasUpvoted = issue?.upvotes?.some((u: { userId: string }) => u.userId === userId);

  const presentationIssue = {
    ...issue,
    affectedStudentsCount,
  };

  const topContent = issue.status === 'VERIFICATION' && issue.authorId === userId ? (
    <VerificationBanner issueId={issueId} token={token} />
  ) : null;

  const rightTopContent = (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
      <div>
        <h3 className="text-[15px] font-bold text-foreground">Support this issue</h3>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Upvoting helps prioritize this issue for the maintenance teams.
        </p>
      </div>
      <Button
        variant={hasUpvoted ? 'default' : 'outline'}
        onClick={() => upvoteMutation.mutate()}
        disabled={upvoteMutation.isPending}
        className="w-full h-10 font-semibold"
      >
        {upvoteMutation.isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <ThumbsUp className={`mr-2 h-4 w-4 ${hasUpvoted ? 'fill-current' : ''}`} />
        )}
        {hasUpvoted ? 'Upvoted' : 'Upvote'} ({supportVotesCount})
      </Button>
    </div>
  );

  const bottomContent = (
    <div className="space-y-6 mt-6">
      {isStudent && (
        <AffectedStatus
          issueId={issueId}
          token={token}
          isAffected={isAffected}
        />
      )}
      <AffectedAreasBreakdown items={breakdown} />
    </div>
  );

  return (
    <IssueDetail
      issue={presentationIssue}
      permissions={{
        canEdit: false,
        canAssignDepartment: false,
        canAssignStaff: false,
        canChangeStatus: false,
        canComment: true,
        canViewInternalNotes: false,
        canUploadAfterPhoto: false,
      }}
      backUrl="/student/issues"
      comments={comments}
      workLogs={workLogs}
      currentUserId={userId ?? ''}
      typingUsers={typingUsers}

      topContent={topContent}
      bottomContent={bottomContent}
      rightTopContent={rightTopContent}

      isSendingComment={sendMutation.isPending}
      isDeletingComment={deleteMutation.isPending}
      onSendComment={(content, imageUrl, isInternal) =>
        sendMutation.mutate({ content, imageUrl, isInternal })
      }
      onDeleteComment={(commentId) => deleteMutation.mutate(commentId)}
      onTyping={notifyTyping}
      onUploadImage={async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetchWithAuth('/api/issues/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        if (!response.ok) throw new Error('Failed to upload image');
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0 && data[0].url) {
          return data[0].url;
        }
        throw new Error('Invalid upload response');
      }}
    />
  );
}
