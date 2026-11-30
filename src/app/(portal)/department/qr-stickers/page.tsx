import { enforceServerDepartmentManager } from '@/lib/server-auth';
import { QrStickerStudio } from '@/features/issues/components/QrStickerStudio';

export default async function DepartmentQrStickersPage() {
  await enforceServerDepartmentManager();
  return <QrStickerStudio portal="department" />;
}
