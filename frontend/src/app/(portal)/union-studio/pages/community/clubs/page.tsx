import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioCommunityClubsPageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="community-clubs"
      lockPageFilter
      pageTitle="Customize Clubs & Organizations"
      pageSubtitle="Edit hero, directory intro, membership guide, and call-to-action sections on /community/clubs"
      companionLinks={[{ href: '/union-studio/clubs', label: 'Manage Club Directory & Proposals' }]}
    />
  );
}
