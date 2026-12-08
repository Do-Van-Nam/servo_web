import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ReportsView } from '@/features/reports';
import { getReport, parseRange } from '@/features/reports/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.titles');
  return { title: t('reports') };
}

export default async function AdminReportsPage({
  searchParams,
}: PageProps<'/[locale]/admin/reports'>) {
  const range = parseRange((await searchParams).range);
  const initial = await getReport(range);
  return <ReportsView key={range} initialRange={range} initial={initial} />;
}
