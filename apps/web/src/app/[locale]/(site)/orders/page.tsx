import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { getSession } from '@/core/auth/session';
import { pageMetadata } from '@/core/seo/metadata';
import { MyOrders } from '@/features/orders';

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('orders'), getLocale()]);
  return pageMetadata({ locale: locale, path: '/orders', title: t('metaTitle'), noIndex: true });
}

/**
 * My orders: personal, so rendered per request. The session only decides whether the
 * account history (`/me/orders`) is queried; the lists themselves load client-side.
 */
export default async function OrdersPage() {
  const [t, user] = await Promise.all([getTranslations('orders'), getSession()]);
  return (
    <div className="mx-auto flex max-w-track flex-col gap-6 px-5 pt-8 pb-16 wide:pt-12">
      <h1 className="m-0 text-h1 font-extrabold tracking-tight">{t('title')}</h1>
      <MyOrders signedIn={user !== null} />
    </div>
  );
}
