import { PortalShell } from '@/components/layout/portal-shell';
import { STAFF_MANAGER_ROUTES } from '@/lib/navigation.config';

export default function DepartmentLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell
      requiredRole="STAFF"
      managerOnlyRoutes={STAFF_MANAGER_ROUTES}
      nonManagerFallbackRoute="/department/dashboard"
    >
      {children}
    </PortalShell>
  );
}
