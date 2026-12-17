import { PortalShell } from '@/components/layout/portal-shell';
import { STAFF_MANAGER_ROUTES } from '@/lib/navigation.config';
import { enforceServerPortalRole, getServerAuthenticatedUser } from '@/lib/server-auth';

export default async function DepartmentLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerAuthenticatedUser();
  enforceServerPortalRole(user, 'STAFF');

  return (
    <PortalShell
      requiredRole="STAFF"
      managerOnlyRoutes={STAFF_MANAGER_ROUTES}
      nonManagerFallbackRoute="/department/dashboard"
      initialUser={user}
    >
      {children}
    </PortalShell>
  );
}
