import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { DashboardView } from '@/features/dashboard';
import { getDashboard } from '@/features/dashboard/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.titles');
  return { title: t('dashboard') };
}

export default async function AdminDashboardPage() {
  const initial = await getDashboard();
  return <DashboardView initial={initial} />;
}
