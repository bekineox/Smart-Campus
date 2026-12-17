import { PortalShell } from '@/components/layout/portal-shell';
import { enforceServerPortalRole, getServerAuthenticatedUser } from '@/lib/server-auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerAuthenticatedUser();
  enforceServerPortalRole(user, 'ADMIN');

  return (
    <PortalShell requiredRole="ADMIN" initialUser={user}>
      {children}
    </PortalShell>
  );
}
