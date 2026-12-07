import { useTranslations } from 'next-intl';

export interface SiteFooterProps {
  /** Opening hours from `GET /restaurant`; the hours line is hidden when unknown. */
  hours?: { open: string; close: string } | null;
}

/** Footer: copyright + opening hours. */
export function SiteFooter({ hours }: SiteFooterProps) {
  const t = useTranslations('site');
  return (
    <footer className="mx-auto mt-16 flex max-w-site flex-wrap justify-between gap-3 border-t border-subtle p-6 text-label text-secondary">
      <span>{t('copyright', { year: new Date().getFullYear() })}</span>
      {hours ? <span>{t('footerHours', hours)}</span> : null}
    </footer>
  );
}
