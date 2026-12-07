import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('pages.notFound');
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-hero-auth p-6">
      <div className="flex max-w-form flex-col items-center gap-4 text-center animate-sw-in">
        <div className="text-display text-accent-text">404</div>
        <h1 className="m-0 text-h3">{t('title')}</h1>
        <p className="m-0 text-body text-secondary">{t('text')}</p>
        <Button asChild size="lg">
          <Link href="/">{t('home')}</Link>
        </Button>
      </div>
    </main>
  );
}
