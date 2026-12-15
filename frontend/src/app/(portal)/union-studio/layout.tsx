import { PortalShell } from '@/components/layout/portal-shell';

export default function UnionStudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell requiredRole={['UNION_PRESIDENT', 'ADMIN']}>{children}</PortalShell>
  );
}
