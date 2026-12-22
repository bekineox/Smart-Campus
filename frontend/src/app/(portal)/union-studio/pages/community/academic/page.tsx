import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioCommunityAcademicPageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="community-academic"
      lockPageFilter
      pageTitle="Academic & Innovation"
      pageSubtitle="Edit hero, academic circles, innovation stories, and programs on /community/academic-innovation"
    />
  );
}
