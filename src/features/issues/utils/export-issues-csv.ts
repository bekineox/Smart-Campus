import { downloadCsv, getCsvDateStamp, type CsvCell } from '@/lib/csv';
import { formatIssueTicketId, type IssueLike } from '@/lib/design-system';
import { getSlaInfo } from '@/features/issues/utils/sla';

type ExportableIssue = IssueLike & {
  assignedStaff?: { id?: string; name?: string | null; email?: string | null } | null;
};

export function exportIssuesCsv(filePrefix: string, issues: ExportableIssue[]): boolean {
  if (!Array.isArray(issues) || issues.length === 0) {
    return false;
  }

  const headers = [
    'Ticket ID',
    'Title',
    'Category',
    'Priority',
    'Status',
    'SLA Status',
    'SLA Target Due',
    'Location',
    'Department',
    'Assignee',
    'Affected Students',
    'Support Votes',
    'Created At',
    'Updated At',
  ];

  const rows: CsvCell[][] = issues.map((issue) => {
    const sla = getSlaInfo({
      status: issue.status,
      priority: issue.priority,
      createdAt: issue.createdAt,
      updatedAt: issue.updatedAt,
    });
    const votes = issue.supportVotesCount ?? issue._count?.upvotes ?? 0;

    return [
      formatIssueTicketId(issue.id, issue.category),
      issue.title,
      issue.category,
      issue.priority,
      issue.status,
      sla.statusText,
      sla.dueAt.toISOString(),
      issue.location,
      issue.assignedDepartment?.name ?? 'Unassigned',
      issue.assignedStaff?.name ?? 'Unassigned',
      issue.affectedStudentsCount ?? 0,
      votes,
      issue.createdAt,
      issue.updatedAt,
    ];
  });

  return downloadCsv(`${filePrefix}-${getCsvDateStamp()}.csv`, headers, rows);
}
