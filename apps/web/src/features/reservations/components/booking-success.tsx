'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

/** Green tick card shown after booking (design `bookDone`). */
export function BookingSuccess({
  code,
  summary,
  onAgain,
}: {
  code: string;
  summary: string;
  onAgain: () => void;
}) {
  const t = useTranslations('book');
  return (
    <div
      role="status"
      className="flex max-w-band flex-col items-center gap-3.5 rounded-sheet bg-surface-1 p-8 text-center animate-sw-pop"
    >
      <div
        aria-hidden
        className="flex size-18 items-center justify-center rounded-pill bg-success-solid text-h2 text-on-success"
      >
        ✓
      </div>
      <h2 className="m-0 text-title">{t('booked')}</h2>
      <p className="m-0 text-body-sm text-secondary">{summary}</p>
      <p className="m-0 text-label text-secondary">
        {t('code')} <b className="text-primary">{code}</b>
      </p>
      <Button variant="secondary" size="md" className="mt-1.5" onClick={onAgain}>
        {t('again')}
      </Button>
    </div>
  );
}
