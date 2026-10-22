'use client';
import { NotificationsPageClient } from '@/features/notifications/components/notifications-page-client';

export default function NotificationsPage() {
  return (
    <NotificationsPageClient
      getIssueUrl={(issueId) => `/department/issues/${issueId}`}
    />
  );
}
