import type { Metadata } from 'next';
import { ServiceReportIssuePage } from '@/features/landing/ServiceReportIssuePage';

export const metadata: Metadata = {
  title: 'Report a Campus Issue — AMU Student Union',
  description:
    'Submit facility, water, electrical, ICT, and welfare concerns through AMU Student Union Campus Care with automated department routing and live advisories.',
};

export default function ServiceReportIssueRoutePage() {
  return <ServiceReportIssuePage />;
}
