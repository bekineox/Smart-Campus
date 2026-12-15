import { useQuery } from "@tanstack/react-query";
import { fetchWithAuth } from "@/lib/api";
import { readApiErrorMessage } from "@/lib/api-error";
import { type IssueLike } from "@/lib/design-system";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock3,
  FileText,
  ThumbsUp,
} from "lucide-react";
import type { DashboardMetric } from "@/features/dashboard/components/types";
import type { LeaderboardEntry, StudentBadge } from "@/features/dashboard/utils/campus-impact";
import type { VerifiedFixItem } from "@/features/dashboard/components/VerifiedImpactFeed";

export interface AwaitingVerificationItem {
  id: string;
  title: string;
  category?: string;
  location?: string;
  afterImageUrl?: string | null;
  updatedAt?: string;
  departmentName?: string | null;
}

export function useStudentDashboard() {
  const router = useRouter();

  const {
    data: dashboardData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["student-dashboard"],
    queryFn: async () => {
      const response = await fetchWithAuth("/api/dashboard/student");
      if (!response.ok) {
        if (response.status === 401) {
          router.push("/login");
        }
        throw new Error(
          await readApiErrorMessage(response, "Failed to fetch dashboard data")
        );
      }
      return response.json();
    },
  });

  const {
    stats = {},
    recentIssues = [],
    recentUpdates = [],
    trendingIssues = [],
    recentlyFixed = [],
    awaitingVerification = [],
    impactSummary = {},
    leaderboard = [],
  } = dashboardData || {};

  const myReports: number = stats.myReports ?? 0;
  const myOpenIssues: number = stats.myOpenIssues ?? 0;
  const myResolvedIssues: number = stats.myResolvedIssues ?? 0;
  const votesContributed: number = stats.votesContributed ?? 0;

  const campusOpenIssues: number = stats.campusOpenIssues ?? stats.openIssues ?? 0;
  const campusResolvedIssues: number = stats.campusResolvedIssues ?? stats.resolvedIssues ?? 0;

  const personalKpis: DashboardMetric[] = [
    {
      label: "Your Submitted Reports",
      value: myReports,
      subtitle: "Total issues you filed",
      icon: FileText,
      color: "text-primary",
      bg: "bg-primary/10",
      href: "/student/my-reports",
    },
    {
      label: "Your Open Reports",
      value: myOpenIssues,
      subtitle: "Currently active or in review",
      icon: Clock3,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-500/10",
      href: "/student/my-reports",
    },
    {
      label: "Your Resolved Reports",
      value: myResolvedIssues,
      subtitle: "Closed & verified fixes",
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
      href: "/student/my-reports",
    },
    {
      label: "Support Votes Given",
      value: votesContributed,
      subtitle: "Campus reports you endorsed",
      icon: ThumbsUp,
      color: "text-[#0F6B5B] dark:text-[#7FE0C7]",
      bg: "bg-[var(--accent)] dark:bg-[#163832]",
      href: "/student/issues?voted=true",
    },
  ];

  const mappedRecentUpdates = recentUpdates.map((issue: IssueLike) => {
    let text = "Reported and queued for review";
    if (issue.status === "RESOLVED") text = "Marked as resolved";
    else if (issue.status === "VERIFICATION") text = "Awaiting student verification";
    else if (issue.status === "IN_PROGRESS") text = "Repair in progress";
    else if (issue.status === "REJECTED") text = "Closed as rejected";
    else if (issue.assignedDepartment?.name)
      text = `Assigned to ${issue.assignedDepartment.name}`;

    return {
      id: issue.id,
      title: issue.title,
      category: issue.category,
      status: issue.status,
      updatedAt: issue.updatedAt,
      text,
    };
  });

  const impactScore: number = impactSummary.impactScore ?? 0;
  const rank: number | null = impactSummary.rank ?? null;
  const studentsHelped: number = impactSummary.studentsHelped ?? 0;
  const badges: StudentBadge[] = impactSummary.badges ?? [];

  return {
    isLoading,
    isError,
    error: error instanceof Error ? error.message : null,
    refetch,
    dashboardData,
    kpis: personalKpis,
    campusStats: {
      openIssues: campusOpenIssues,
      resolvedIssues: campusResolvedIssues,
    },
    recentIssues,
    trendingIssues,
    mappedRecentUpdates,
    recentlyFixed: recentlyFixed as VerifiedFixItem[],
    awaitingVerification: awaitingVerification as AwaitingVerificationItem[],
    impactSummary: {
      impactScore,
      rank,
      studentsHelped,
      badges,
    },
    leaderboard: leaderboard as LeaderboardEntry[],
  };
}
