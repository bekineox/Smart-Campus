import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioAboutPageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="about"
      lockPageFilter
      pageTitle="Customize About Page"
      pageSubtitle="Edit story, mission, mandate, leadership intro, and impact sections on /about"
      companionLinks={[{ href: '/union-studio/leadership', label: 'Manage Leadership Roster' }]}
    />
  );
}
