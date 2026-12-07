import { useTranslations } from 'next-intl';

/** Keyboard users jump straight to `#main`. */
export function SkipLink() {
  const t = useTranslations('common');
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-pill focus:bg-inverse focus:px-4 focus:py-2 focus:text-ui focus:font-bold focus:text-on-inverse"
    >
      {t('skipToContent')}
    </a>
  );
}
