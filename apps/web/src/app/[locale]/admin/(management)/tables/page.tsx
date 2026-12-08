import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { TablesAdmin } from '@/features/tables-admin';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.titles');
  return { title: t('tables') };
}

export default function AdminTablesPage() {
  return <TablesAdmin />;
}
