'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import { TableSkeleton } from '@/components/ui/feedback/loading-state';

export default function DepartmentAssignedIssuesRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/department/issues');
  }, [router]);

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar title="Work Queue" />
      <PageContainer>
        <p className="text-[13px] text-muted-foreground">
          Redirecting to your unified{' '}
          <Link href="/department/issues" className="font-medium text-primary hover:underline">
            Work Queue
          </Link>
          ...
        </p>
        <TableSkeleton rows={5} columns={5} />
      </PageContainer>
    </div>
  );
}
