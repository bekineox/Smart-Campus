import { enforceServerDepartmentManager } from '@/lib/server-auth';
import { DepartmentTeamWorkspace } from '@/features/departments/components/DepartmentTeamWorkspace';

export default async function DepartmentTeamPage() {
  await enforceServerDepartmentManager();
  return <DepartmentTeamWorkspace />;
}
