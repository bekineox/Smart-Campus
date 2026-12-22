import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioHomePageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="home"
      relatedPageKeys={['home', 'site']}
      lockPageFilter
      pageTitle="Home"
      pageSubtitle="Edit hero banner, video, homepage sections, and global header/footer settings shown on /"
    />
  );
}
