import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioServiceTrackConcernsPageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="services-track"
      lockPageFilter
      pageTitle="Customize Track Reported Concerns"
      pageSubtitle="Edit hero and public transparency board copy shown on /services/track-concerns"
    />
  );
}
