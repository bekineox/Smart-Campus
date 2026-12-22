import { UnionContentProvider } from '@/features/landing/useUnionContent';
import { PublicOverviewProvider } from '@/features/landing/usePublicOverview';
import {
  fetchServerPublicOverview,
  fetchServerUnionContent,
} from '@/lib/server-union-content';

export const dynamic = 'force-dynamic';

export default async function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [initialData, initialOverview] = await Promise.all([
    fetchServerUnionContent(),
    fetchServerPublicOverview(),
  ]);

  return (
    <UnionContentProvider initialData={initialData}>
      <PublicOverviewProvider initialData={initialOverview}>
        {children}
      </PublicOverviewProvider>
    </UnionContentProvider>
  );
}
