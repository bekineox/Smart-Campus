import { PortalShell } from '@/components/layout/portal-shell';
import { enforceServerPortalRole, getServerAuthenticatedUser } from '@/lib/server-auth';

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerAuthenticatedUser();
  enforceServerPortalRole(user, 'STUDENT');

  return (
    <PortalShell requiredRole="STUDENT" maxWidth initialUser={user}>
      {children}
    </PortalShell>
  );
}
