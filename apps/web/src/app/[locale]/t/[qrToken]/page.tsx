import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { QrShell } from '@/components/layout/qr-shell';
import { EmptyState } from '@/components/ui/feedback';
import { pageMetadata } from '@/core/seo/metadata';
import { getCategories, getDishes } from '@/features/menu/server';
import { QrOrdering } from '@/features/qr';
import { getQrSession } from '@/features/qr/server';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/t/[qrToken]'>): Promise<Metadata> {
  const [{ qrToken }, t, locale] = await Promise.all([params, getTranslations('qr'), getLocale()]);
  const session = await getQrSession(qrToken);
  return pageMetadata({
    locale: locale,
    path: `/t/${qrToken}`,
    title: t('metaTitle', { table: session?.table.name ?? '—' }),
    noIndex: true,
  });
}

/** QR table ordering: per-request snapshot of the table session, then live via SSE. */
export default async function QrTablePage({ params }: PageProps<'/[locale]/t/[qrToken]'>) {
  const { qrToken } = await params;
  const [t, session, categories, dishes] = await Promise.all([
    getTranslations('qr'),
    getQrSession(qrToken),
    getCategories(),
    getDishes(),
  ]);
  if (!session) {
    return (
      <QrShell where="—">
        <div className="px-4.5 py-10">
          <EmptyState title={t('invalidTable')} />
        </div>
      </QrShell>
    );
  }
  return (
    <QrOrdering token={qrToken} initialSession={session} dishes={dishes} categories={categories} />
  );
}
