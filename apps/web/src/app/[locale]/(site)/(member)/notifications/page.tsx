import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { pageMetadata } from '@/core/seo/metadata';
import { NotificationsList } from '@/features/notifications';

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('notifications'), getLocale()]);
  return pageMetadata({
    locale: locale,
    path: '/notifications',
    title: t('metaTitle'),
    noIndex: true,
  });
}

export default async function NotificationsPage() {
  const t = await getTranslations('notifications');
  return (
    <div className="mx-auto flex max-w-track flex-col gap-6 px-5 pt-8 pb-16 wide:pt-12">
      <h1 className="m-0 text-h1 font-extrabold tracking-tight">{t('title')}</h1>
      <NotificationsList />
    </div>
  );
}
