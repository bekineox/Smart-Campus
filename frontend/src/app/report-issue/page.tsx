'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import { buildLoginRedirectUrl } from '@/lib/auth-redirect';

function QrReportDispatcher() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qs = searchParams.toString();
  const suffix = qs ? `?${qs}` : '';
  const loginRedirectUrl = buildLoginRedirectUrl(`/report-issue${suffix}`);

  useEffect(() => {
    let cancelled = false;

    async function routeByRole() {
      try {
        const res = await fetchWithAuth('/api/auth/profile', {
          credentials: 'include',
        });
        if (cancelled) return;

        if (!res.ok) {
          router.replace(loginRedirectUrl);
          return;
        }

        const profile = (await res.json()) as { role?: string };
        if (cancelled) return;

        if (profile.role === 'ADMIN') {
          router.replace(`/admin/qr-stickers/preview${suffix}`);
        } else if (profile.role === 'STAFF') {
          router.replace(`/department/qr-stickers/preview${suffix}`);
        } else {
          router.replace(`/student/report-issue${suffix}`);
        }
      } catch {
        if (!cancelled) {
          router.replace(loginRedirectUrl);
        }
      }
    }

    void routeByRole();
    return () => {
      cancelled = true;
    };
  }, [router, suffix, loginRedirectUrl]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p className="text-[13px] font-medium">Opening Smart Campus QR sticker...</p>
    </div>
  );
}

export default function ReportIssueQrRedirectPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <QrReportDispatcher />
    </Suspense>
  );
}
