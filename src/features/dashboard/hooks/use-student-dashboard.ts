import { useQuery } from "@tanstack/react-query";
import { fetchWithAuth } from "@/lib/api";
import { ISSUE_CATEGORY_EMOJI, type IssueLike } from "@/lib/design-system";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ThumbsUp,
} from "lucide-react";

export function useStudentDashboard() {
  const router = useRouter();

  const { data: dashboardData, isLoading, isError } = useQuery({
    queryKey: ["student-dashboard"],
    queryFn: async () => {
      const response = await fetchWithAuth("/api/dashboard/student");
      if (!response.ok) {
        if (response.status === 401) {
          router.push("/login");
        }
        throw new Error("Failed to fetch dashboard data");
      }
      return response.json();
    },
  });

  const {
    stats = {},
    recentIssues = [],
    recentUpdates = [],
    trendingIssues = [],
  } = dashboardData || {};

  const myReports = stats.myReports || 0;
  const openIssues = stats.openIssues || 0;
  const resolvedIssues = stats.resolvedIssues || 0;
  const votesContributed = stats.votesContributed || 0;

  const kpis = [
    {
      label: "Issues Reported",
      value: myReports,
      subtitle: "Your submissions",
      icon: BarChart3,
      color: "text-primary",
      bg: "bg-primary/10",
      href: "/student/my-reports",
    },
    {
      label: "Open Issues",
      value: openIssues,
      subtitle: "Campus-wide active",
      icon: AlertTriangle,
      color: "text-[#F59E0B]",
      bg: "bg-[#FEF3C7]",
      href: "/student/issues?status=open",
    },
    {
      label: "Resolved Issues",
      value: resolvedIssues,
      subtitle: "Successfully closed",
      icon: CheckCircle2,
      color: "text-[#16A34A]",
      bg: "bg-[#DCFCE7]",
      href: "/student/issues?status=RESOLVED",
    },
    {
      label: "Votes Contributed",
      value: votesContributed,
      subtitle: "Issues you supported",
      icon: ThumbsUp,
      color: "text-teal",
      bg: "bg-teal/10",
      href: "/student/issues?voted=true",
    },
  ];

  const mappedRecentUpdates = recentUpdates.map((issue: IssueLike) => {
    let text = "Recently reported";
    if (issue.status === "RESOLVED") text = "Marked as resolved";
    else if (issue.status === "IN_PROGRESS")
      text = "Status changed to in progress";
    else if (issue.assignedDepartment?.name)
      text = `Assigned to ${issue.assignedDepartment.name}`;

    return {
      id: issue.id,
      title: issue.title,
      emoji: ISSUE_CATEGORY_EMOJI[issue.category] ?? "📋",
      text,
    };
  });

  return {
    isLoading,
    isError,
    dashboardData,
    kpis,
    recentIssues,
    trendingIssues,
    mappedRecentUpdates,
  };
}
