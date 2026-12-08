import { getTranslations } from 'next-intl/server';
import { type ReactNode } from 'react';
import { Link } from '@/i18n/navigation';

/** "Món nổi bật" heading with the "Xem thực đơn →" link; the grid is passed as children. */
export async function FeaturedSection({ children }: { children: ReactNode }) {
  const t = await getTranslations('home');
  return (
    <section className="mx-auto flex max-w-site flex-col gap-5 px-6 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="m-0 text-h2">{t('featured')}</h2>
        <Link
          href="/menu"
          className="focus-ring py-2 text-body-sm font-bold text-accent-text hover:text-primary hover:underline"
        >
          {t('seeMenu')} →
        </Link>
      </div>
      {children}
    </section>
  );
}
