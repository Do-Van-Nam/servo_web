import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { MenuAdmin } from '@/features/menu-admin';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.titles');
  return { title: t('menu') };
}

export default function AdminMenuPage() {
  return <MenuAdmin />;
}
