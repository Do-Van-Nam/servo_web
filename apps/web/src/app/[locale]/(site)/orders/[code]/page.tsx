import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { pageMetadata } from '@/core/seo/metadata';
import { LiveOrderTracking } from '@/features/orders';
import { getTrackedOrder } from '@/features/orders/server';
import { Link } from '@/i18n/navigation';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/orders/[code]'>): Promise<Metadata> {
  const [{ code }, t, locale] = await Promise.all([params, getTranslations('track'), getLocale()]);
  return pageMetadata({
    locale: locale,
    path: `/orders/${code}`,
    title: t('metaTitle', { code }),
    noIndex: true,
  });
}

/** Order tracking: server-rendered snapshot, then live through SSE (`?token=` from checkout). */
export default async function TrackOrderPage({
  params,
  searchParams,
}: PageProps<'/[locale]/orders/[code]'>) {
  const [{ code }, { token }, t, to] = await Promise.all([
    params,
    searchParams,
    getTranslations('track'),
    getTranslations('orders'),
  ]);
  const tokenValue = typeof token === 'string' ? token : null;
  const order = tokenValue ? await getTrackedOrder(code, tokenValue) : null;
  return (
    <div className="mx-auto flex max-w-track flex-col gap-6 px-5 pt-8 pb-16 wide:pt-12">
      {order && tokenValue ? (
        <LiveOrderTracking initial={order} token={tokenValue} />
      ) : (
        <EmptyState
          title={t('notFound')}
          action={
            <Link href="/orders" className={buttonVariants({ variant: 'primary', size: 'md' })}>
              {to('title')}
            </Link>
          }
        />
      )}
    </div>
  );
}
