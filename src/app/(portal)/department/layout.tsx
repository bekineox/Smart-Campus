import { PortalShell } from '@/components/layout/portal-shell';

export default function DepartmentLayout({ children }: { children: React.ReactNode }) {
  return <PortalShell requiredRole="STAFF">{children}</PortalShell>;
}
