import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioHomePageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="home"
      relatedPageKeys={['home', 'site']}
      lockPageFilter
      pageTitle="Customize Home Page"
      pageSubtitle="Edit hero banner, mission intro, sections, and global header/footer settings shown on /"
    />
  );
}
