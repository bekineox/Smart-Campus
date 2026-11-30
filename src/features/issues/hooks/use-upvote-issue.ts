import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchWithAuth } from "@/lib/api";
import { invalidateStudentIssueCaches } from "@/features/issues/utils/cache-invalidation";

export function useUpvoteIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (issueId: string) => {
      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to toggle upvote");
      return response.json();
    },
    onSuccess: (_data, issueId) => {
      void invalidateStudentIssueCaches(queryClient, issueId);
    },
  });
}
