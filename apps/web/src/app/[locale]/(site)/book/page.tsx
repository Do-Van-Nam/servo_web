import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { getRestaurantInfo } from '@/core/restaurant/restaurant-info';
import { pageMetadata } from '@/core/seo/metadata';
import { BookingForm } from '@/features/reservations';

/** Booking: static shell (ISR); slots are fetched client-side from the availability endpoint. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('book'), getLocale()]);
  return pageMetadata({
    locale: locale,
    path: '/book',
    title: t('metaTitle'),
    description: t('metaDescription'),
  });
}

export default async function BookPage() {
  const [t, info] = await Promise.all([getTranslations('book'), getRestaurantInfo()]);
  return (
    <div className="mx-auto flex max-w-site flex-col gap-6 px-5 pt-8 pb-16 wide:px-8 wide:pt-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-h1 font-extrabold tracking-tight">{t('title')}</h1>
        <p className="m-0 text-body-lg text-secondary">{t('subtitle')}</p>
      </header>
      <BookingForm holdMinutes={info?.reservationHoldMinutes ?? 15} />
    </div>
  );
}
