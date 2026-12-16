import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioCommunityCulturePageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="community-culture"
      lockPageFilter
      pageTitle="Customize Culture, Arts & Sports"
      pageSubtitle="Edit cultural highlights, arts, and athletics showcase sections on /community/culture-sports"
    />
  );
}
