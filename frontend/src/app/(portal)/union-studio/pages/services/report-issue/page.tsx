import { UnionStudioPagesEditor } from '@/features/union-cms/components/UnionStudioPagesEditor';

export default function UnionStudioServiceReportIssuePageEditor() {
  return (
    <UnionStudioPagesEditor
      initialPageKey="services-report"
      lockPageFilter
      pageTitle="Customize Report a Campus Issue"
      pageSubtitle="Edit hero and pre-triage intake guidance shown on /services/report-issue"
    />
  );
}
