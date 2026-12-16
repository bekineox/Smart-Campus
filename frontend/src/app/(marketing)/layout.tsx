import './marketing.css';
import { UnionContentProvider } from '@/features/landing/useUnionContent';
import { fetchServerUnionContent } from '@/lib/server-union-content';

export const dynamic = 'force-dynamic';

export default async function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialData = await fetchServerUnionContent();

  return <UnionContentProvider initialData={initialData}>{children}</UnionContentProvider>;
}
