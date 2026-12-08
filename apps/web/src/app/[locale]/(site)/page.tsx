import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { env } from '@/core/env';
import { reportError } from '@/core/errors';
import { getRestaurantInfo } from '@/core/restaurant/restaurant-info';
import { pageMetadata } from '@/core/seo/metadata';
import { BookBand, FeaturedSection, HomeHero, InfoTiles, RestaurantJsonLd } from '@/features/home';
import { FeaturedDishes } from '@/features/menu';
import { getDishes } from '@/features/menu/server';

/** Home: static, regenerated at most every minute (ISR). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('home'), getLocale()]);
  return pageMetadata({
    locale: locale,
    path: '/',
    title: t('metaTitle'),
    description: t('metaDescription'),
    absoluteTitle: true,
  });
}

export default async function HomePage() {
  const [t, locale, info, featured] = await Promise.all([
    getTranslations('home'),
    getLocale(),
    getRestaurantInfo(),
    getDishes({ featured: true, limit: 4 }).catch((error: unknown) => {
      reportError(error, { scope: 'home:featured' });
      return [];
    }),
  ]);
  return (
    <>
      <RestaurantJsonLd
        info={info}
        siteUrl={env.NEXT_PUBLIC_SITE_URL}
        locale={locale}
        description={t('metaDescription')}
      />
      <HomeHero info={info} />
      <div className="mx-auto flex max-w-site flex-col gap-12 px-5 py-10 wide:px-8 wide:py-14">
        <InfoTiles info={info} />
        <FeaturedSection>
          <FeaturedDishes dishes={featured} />
        </FeaturedSection>
        <BookBand holdMinutes={info?.reservationHoldMinutes ?? 15} />
      </div>
    </>
  );
}
