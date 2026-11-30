
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { Loader2, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuthToken, getUserIdFromToken } from '@/lib/use-auth-token';
import { fetchWithAuth } from '@/lib/api';
import { readApiErrorMessage } from '@/lib/api-error';
import { InlineErrorAlert } from '@/components/ui/feedback/error-state';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { IssueDetail } from '@/features/issues/components/detail/IssueDetail';
import { useIssueComments } from '@/features/issues/hooks/use-issue-comments';
import { uploadCommentImage, deleteCommentImage } from '@/features/issues/utils/upload-client';

// Student specific components
import { VerificationBanner } from '@/features/issues/components/student-detail/VerificationBanner';
import { StudentProgressTracker } from '@/features/issues/components/student-detail/StudentProgressTracker';
import { StudentReporterActionsCard } from '@/features/issues/components/student-detail/StudentReporterActionsCard';
import { MapPinInfo } from '@/features/issues/components/student-detail/MapPinInfo';
import { AffectedStatus } from '@/features/issues/components/student-detail/AffectedStatus';
import { AffectedAreasBreakdown } from '@/features/issues/components/affected-areas-breakdown';
import { canStudentEditIssue } from '@/features/issues/utils/issue-permissions';
import { invalidateStudentIssueCaches } from '@/features/issues/utils/cache-invalidation';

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

  const upvoteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, 'Failed to update vote'));
      }
      return response.json();
    },
    onSuccess: () => {
      void invalidateStudentIssueCaches(queryClient, issueId);
    },
  });

  const {
    comments,
    mentionCandidates,
    sendMutation,
    editMutation,
    deleteMutation,
    commentError,
    clearCommentError,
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

  const topContent = (
    <div className="space-y-4">
      <StudentProgressTracker issue={presentationIssue} />
      {isStudent && (
        <StudentReporterActionsCard
          issue={presentationIssue}
          currentUserId={userId ?? ''}
          currentUserRole={profile?.role}
          token={token}
          onWithdrawn={() => router.push('/student/issues')}
        />
      )}
      {issue.status === 'VERIFICATION' && issue.authorId === userId && (
        <VerificationBanner issueId={issueId} token={token} />
      )}
    </div>
  );

  const rightTopContent = (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-5 shadow-card space-y-4">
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
        <InlineErrorAlert
          message={
            upvoteMutation.isError
              ? upvoteMutation.error instanceof Error
                ? upvoteMutation.error.message
                : 'Failed to update vote. Please try again.'
              : null
          }
          onDismiss={() => upvoteMutation.reset()}
        />
      </div>

      <MapPinInfo
        latitude={issue.latitude}
        longitude={issue.longitude}
        location={issue.location}
      />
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
        canEdit: canStudentEditIssue(
          { id: userId ?? '', role: profile?.role ?? 'STUDENT' },
          presentationIssue
        ),
        canAssignDepartment: false,
        canAssignStaff: false,
        canChangeStatus: false,
        canComment: true,
        canViewInternalNotes: false,
        canUploadAfterPhoto: false,
        canPrintWorkOrder: false,
      }}
      backUrl="/student/issues"
      comments={comments}
      workLogs={issue.workLogs ?? []}
      currentUserId={userId ?? ''}
      typingUsers={typingUsers}
      mentionCandidates={mentionCandidates}
      commentError={commentError}
      onClearCommentError={clearCommentError}

      topContent={topContent}
      bottomContent={bottomContent}
      rightTopContent={rightTopContent}

      isSendingComment={sendMutation.isPending}
      isEditingComment={editMutation.isPending}
      isDeletingComment={deleteMutation.isPending}
      onSendComment={(content, imageUrl, isInternal) =>
        sendMutation.mutateAsync({ content, imageUrl, isInternal })
      }
      onEditComment={(commentId, content, imageUrl) =>
        editMutation.mutate({ commentId, content, imageUrl })
      }
      onDeleteComment={(commentId) => deleteMutation.mutate(commentId)}
      onTyping={notifyTyping}
      onUploadImage={uploadCommentImage}
      onRemoveUploadedImage={deleteCommentImage}
    />
  );
}
