import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioActivitiesPageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="activities"
      relatedPageKeys={['activities', 'activities-past']}
      lockPageFilter
      pageTitle="Customize Activities"
      pageSubtitle="Edit Activities & Events and Past Activities sections shown on /activities and /activities/past"
      companionLinks={[{ href: '/union-studio/activities', label: 'Manage Events & RSVPs' }]}
    />
  );
}
