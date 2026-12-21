import { redirect } from 'next/navigation';

export default function UnionStudioNewsPageCustomizer() {
  redirect('/union-studio/pages?page=news');
}
