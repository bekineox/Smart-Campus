import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchWithAuth } from "@/lib/api";
import { readApiErrorMessage } from "@/lib/api-error";
import { invalidateStudentIssueCaches } from "@/features/issues/utils/cache-invalidation";
import { useToast } from "@/components/providers/toast-provider";

type UpvoteResponse = {
  message?: string;
  status?: "added" | "removed" | "already_added";
};

type CachedIssueWithVotes = {
  hasUpvoted?: boolean;
  supportVotesCount?: number;
  _count?: { upvotes?: number };
  upvotes?: Array<{ userId?: string }>;
  [key: string]: unknown;
};

type CachedImpact = {
  supportVotesCount?: number;
  [key: string]: unknown;
};

function patchDetailCache(
  queryClient: ReturnType<typeof useQueryClient>,
  queryKey: readonly unknown[],
  updater: (old: CachedIssueWithVotes) => CachedIssueWithVotes,
) {
  queryClient.setQueryData<CachedIssueWithVotes>(queryKey, (old) =>
    old ? updater(old) : old,
  );
}

function applyOptimisticVote(
  queryClient: ReturnType<typeof useQueryClient>,
  issueId: string,
  nextUpvoted: boolean,
) {
  const updateVotes = (old: CachedIssueWithVotes): CachedIssueWithVotes => {
    const wasUpvoted =
      Boolean(old.hasUpvoted) ||
      (Array.isArray(old.upvotes) && old.upvotes.length > 0 && old.supportVotesCount == null);
    const currentCount =
      old.supportVotesCount ?? old._count?.upvotes ?? old.upvotes?.length ?? 0;
    let nextCount = currentCount;
    if (wasUpvoted !== nextUpvoted) {
      nextCount = Math.max(0, currentCount + (nextUpvoted ? 1 : -1));
    }

    return {
      ...old,
      hasUpvoted: nextUpvoted,
      supportVotesCount: nextCount,
      ...(old._count ? { _count: { ...old._count, upvotes: nextCount } } : {}),
      // The detail view falls back to scanning this relation for the current
      // user; keep it consistent with the explicit hasUpvoted flag.
      ...(Array.isArray(old.upvotes) ? { upvotes: [] } : {}),
    };
  };

  patchDetailCache(queryClient, ["issue", issueId], updateVotes);
  patchDetailCache(queryClient, ["department-issue", issueId], updateVotes);

  queryClient.setQueryData<CachedImpact>(["issue-impact", issueId], (old) => {
    if (!old) return old;
    const issue = queryClient.getQueryData<CachedIssueWithVotes>(["issue", issueId]);
    const nextCount = issue?.supportVotesCount ?? old.supportVotesCount;
    return {
      ...old,
      ...(typeof nextCount === "number" ? { supportVotesCount: nextCount } : {}),
    };
  });
}

export function useUpvoteIssue() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (issueId: string): Promise<UpvoteResponse> => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, "Failed to update vote"));
      }
      return response.json();
    },
    onMutate: async (issueId) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["issue", issueId] }),
        queryClient.cancelQueries({ queryKey: ["department-issue", issueId] }),
        queryClient.cancelQueries({ queryKey: ["issue-impact", issueId] }),
      ]);

      const previousIssue = queryClient.getQueryData<CachedIssueWithVotes>([
        "issue",
        issueId,
      ]);
      const previousDepartmentIssue = queryClient.getQueryData<CachedIssueWithVotes>([
        "department-issue",
        issueId,
      ]);
      const previousImpact = queryClient.getQueryData<CachedImpact>([
        "issue-impact",
        issueId,
      ]);

      const base = previousIssue ?? previousDepartmentIssue;
      const currentlyUpvoted =
        Boolean(base?.hasUpvoted) ||
        (Array.isArray(base?.upvotes) &&
          base.upvotes.length > 0 &&
          base.supportVotesCount == null);

      applyOptimisticVote(queryClient, issueId, !currentlyUpvoted);

      return { previousIssue, previousDepartmentIssue, previousImpact };
    },
    onError: (error, issueId, context) => {
      if (context?.previousIssue !== undefined) {
        queryClient.setQueryData(["issue", issueId], context.previousIssue);
      }
      if (context?.previousDepartmentIssue !== undefined) {
        queryClient.setQueryData(
          ["department-issue", issueId],
          context.previousDepartmentIssue,
        );
      }
      if (context?.previousImpact !== undefined) {
        queryClient.setQueryData(["issue-impact", issueId], context.previousImpact);
      }
      toast.error(error instanceof Error ? error.message : "Failed to update vote");
    },
    onSuccess: (data, issueId) => {
      if (data?.status === "added" || data?.status === "already_added" || data?.status === "removed") {
        applyOptimisticVote(queryClient, issueId, data.status !== "removed");
      }
      void invalidateStudentIssueCaches(queryClient, issueId);
      if (data?.status === "removed") {
        toast.info(data.message ?? "Upvote removed");
      } else if (data?.status === "already_added") {
        toast.info(data.message ?? "Already supported");
      } else {
        toast.success(data?.message ?? "Upvote added");
      }
    },
  });
}
