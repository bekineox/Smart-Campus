import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioServiceScholarshipsPageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="services-scholarships"
      lockPageFilter
      pageTitle="Customize Scholarships & Internships"
      pageSubtitle="Edit hero, directory intro, and endorsement advisory shown on /services/scholarships-internships"
      companionLinks={[{ href: '/union-studio/opportunities', label: 'Manage Scholarships & Endorsements' }]}
    />
  );
}
