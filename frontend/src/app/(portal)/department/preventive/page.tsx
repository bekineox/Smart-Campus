import { enforceServerDepartmentManager } from '@/lib/server-auth';
import { PreventiveWorkspace } from '@/features/preventive/components/PreventiveWorkspace';

export default async function DepartmentPreventivePage() {
  await enforceServerDepartmentManager();
  return <PreventiveWorkspace portal="department" />;
}
