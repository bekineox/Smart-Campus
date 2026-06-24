import { redirect } from 'next/navigation';

export default function DepartmentRedirectPage() {
  redirect('/admin/departments');
}
