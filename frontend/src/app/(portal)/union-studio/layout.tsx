import { PortalShell } from '@/components/layout/portal-shell';
import { enforceServerPortalRole, getServerAuthenticatedUser } from '@/lib/server-auth';

export default async function UnionStudioLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerAuthenticatedUser();
  enforceServerPortalRole(user, ['UNION_PRESIDENT', 'ADMIN']);

  return (
    <PortalShell requiredRole={['UNION_PRESIDENT', 'ADMIN']} initialUser={user}>
      {children}
    </PortalShell>
  );
}
