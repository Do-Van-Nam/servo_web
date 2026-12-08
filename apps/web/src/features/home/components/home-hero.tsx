import { type RestaurantInfo } from '@servo/contracts';
import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/button';
import { ImageSlot } from '@/components/ui/image-slot';
import { Link } from '@/i18n/navigation';

/** Hero: eyebrow (hours), display title, CTAs and the signature photo slot. */
export async function HomeHero({ info }: { info: RestaurantInfo | null }) {
  const t = await getTranslations('home');
  return (
    <section className="bg-hero px-6 pt-14 pb-16">
      <div className="mx-auto grid max-w-site items-center gap-10 grid-fit-80">
        <div className="flex flex-col gap-5.5">
          <div className="text-label font-semibold uppercase tracking-label text-secondary">
            {t('heroEyebrow', {
              open: info?.openTime ?? '10:00',
              close: info?.closeTime ?? '22:00',
            })}
          </div>
          <h1 className="m-0 text-display text-balance">{t('heroTitle')}</h1>
          <p className="m-0 max-w-hero-text text-body-lg text-pretty text-secondary">
            {t('heroText')}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/book" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
              {t('bookTable')}
            </Link>
            <Link href="/menu" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
              {t('orderOnline')}
            </Link>
          </div>
        </div>
        <ImageSlot
          src={null}
          alt={t('heroImageAlt')}
          placeholder={t('heroImageAlt')}
          className="rounded-sheet"
          priority
        />
      </div>
    </section>
  );
}
