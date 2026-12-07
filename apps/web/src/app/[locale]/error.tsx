'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { reportError } from '@/core/errors';
import { Link } from '@/i18n/navigation';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('pages.error');
  useEffect(() => {
    reportError(error, { digest: error.digest });
  }, [error]);
  return (
    <main id="main" role="alert" className="flex min-h-[60dvh] items-center justify-center p-6">
      <div className="flex max-w-form flex-col items-center gap-4 rounded-sheet bg-surface-1 px-6 py-10 text-center">
        <span
          aria-hidden
          className="flex size-14 items-center justify-center rounded-pill bg-danger-soft text-h4 text-danger"
        >
          !
        </span>
        <h1 className="m-0 text-title">{t('title')}</h1>
        <p className="m-0 text-body-sm text-secondary">{t('text')}</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button onClick={reset}>{t('retry')}</Button>
          <Button asChild variant="secondary">
            <Link href="/">{t('home')}</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
