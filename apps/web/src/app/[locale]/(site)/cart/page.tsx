import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { reportError } from '@/core/errors';
import { getRestaurantInfo } from '@/core/restaurant/restaurant-info';
import { pageMetadata } from '@/core/seo/metadata';
import { CheckoutView } from '@/features/checkout';
import { getDishes } from '@/features/menu/server';

/** Cart / checkout: static shell (ISR); the cart itself lives in localStorage. */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('cart'), getLocale()]);
  return pageMetadata({ locale: locale, path: '/cart', title: t('metaTitle'), noIndex: true });
}

export default async function CartPage() {
  const [t, info, dishes] = await Promise.all([
    getTranslations('cart'),
    getRestaurantInfo(),
    getDishes().catch((error: unknown) => {
      reportError(error, { scope: 'cart:getDishes' });
      return null;
    }),
  ]);
  return (
    <div className="mx-auto flex max-w-site flex-col gap-6 px-5 pt-8 pb-16 wide:px-8 wide:pt-12">
      <h1 className="m-0 text-h1 font-extrabold tracking-tight">{t('title')}</h1>
      <CheckoutView
        initialDishes={dishes}
        vatRate={info?.vatRate ?? 0.08}
        deliveryFee={info?.deliveryFee ?? 0}
        pickupMinutes={20}
      />
    </div>
  );
}
