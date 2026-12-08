import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

/** "Đặt bàn cho tối nay" band at the bottom of the home page. */
export async function BookBand({ holdMinutes }: { holdMinutes: number }) {
  const t = await getTranslations('home');
  return (
    <section className="mx-auto max-w-site px-6 pt-12">
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-sheet bg-surface-1 p-8">
        <div className="flex max-w-band flex-col gap-2">
          <h2 className="m-0 text-h3">{t('bandTitle')}</h2>
          <p className="m-0 text-body text-pretty text-secondary">
            {t('bandText', { minutes: holdMinutes })}
          </p>
        </div>
        <Link href="/book" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
          {t('bookTable')}
        </Link>
      </div>
    </section>
  );
}
