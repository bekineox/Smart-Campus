import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';
import { STUDIO_EDITABLE_PAGE_SECTIONS } from '@/features/union-cms/catalog-defaults';

const VALID_PAGE_KEYS = new Set(STUDIO_EDITABLE_PAGE_SECTIONS.map((s) => s.pageKey));

export default async function UnionStudioPagesPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const requestedPage = typeof params.page === 'string' ? params.page : undefined;
  const initialPageKey =
    requestedPage && VALID_PAGE_KEYS.has(requestedPage) ? requestedPage : undefined;

  return <UnionStudioPagesEditor key={initialPageKey ?? 'all'} initialPageKey={initialPageKey} />;
}
