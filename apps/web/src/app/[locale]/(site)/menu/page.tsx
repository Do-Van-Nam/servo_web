import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { getRestaurantInfo } from '@/core/restaurant/restaurant-info';
import { pageMetadata } from '@/core/seo/metadata';
import { MenuBrowser } from '@/features/menu';
import { getCategories, getDishes } from '@/features/menu/server';

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale, info] = await Promise.all([
    getTranslations('menu'),
    getLocale(),
    getRestaurantInfo(),
  ]);
  return pageMetadata({
    locale: locale,
    path: '/menu',
    title: t('metaTitle'),
    description: t('metaDescription', { km: info?.deliveryRadiusKm ?? 5 }),
  });
}

/** Menu: server-rendered per request (`?category=`), data from the cached menu fetches. */
export default async function MenuPage({ searchParams }: PageProps<'/[locale]/menu'>) {
  const { category } = await searchParams;
  const [t, info, categories, dishes] = await Promise.all([
    getTranslations('menu'),
    getRestaurantInfo(),
    getCategories(),
    getDishes(),
  ]);
  return (
    <div className="mx-auto flex max-w-site flex-col gap-6 px-5 pt-8 pb-32 wide:px-8 wide:pt-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-h1 font-extrabold tracking-tight">{t('title')}</h1>
        <p className="m-0 text-body-lg text-secondary">
          {t('subtitle', { km: info?.deliveryRadiusKm ?? 5 })}
        </p>
      </header>
      <MenuBrowser
        categories={categories}
        dishes={dishes}
        activeSlug={typeof category === 'string' ? category : null}
      />
    </div>
  );
}
