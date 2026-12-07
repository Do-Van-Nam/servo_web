import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pages.forbidden');
  return { title: t('metaTitle'), robots: { index: false } };
}

/** Shown when a signed-in user lacks the role for a page (proxy / requireUser redirect here). */
export default async function ForbiddenPage() {
  const t = await getTranslations('pages.forbidden');
  return (
    <div className="flex w-full max-w-form flex-col items-center gap-4 rounded-sheet bg-surface-1 p-8 text-center shadow-float animate-sw-pop">
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-pill bg-pink-soft text-h4 text-pink"
      >
        !
      </span>
      <h1 className="m-0 text-title">{t('title')}</h1>
      <p className="m-0 text-body text-secondary">{t('text')}</p>
      <div className="flex flex-wrap justify-center gap-2.5">
        <Button asChild>
          <Link href="/">{t('home')}</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/login">{t('switch')}</Link>
        </Button>
      </div>
    </div>
  );
}
