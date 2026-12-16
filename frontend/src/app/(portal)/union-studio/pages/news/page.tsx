import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioNewsPageCustomizer() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="news"
      lockPageFilter
      pageTitle="Customize News Page"
      pageSubtitle="Edit Newsroom hero and archive sections shown on /news"
      companionLinks={[{ href: '/union-studio/news', label: 'Manage Newsroom Dispatches' }]}
    />
  );
}
