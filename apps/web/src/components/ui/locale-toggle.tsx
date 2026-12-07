'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { type AppLocale } from '@/i18n/routing';
import { Segmented } from './segmented';

/** VI / EN switch: keeps the current path and query, swaps the locale prefix. */
export function LocaleToggle({ className }: { className?: string }) {
  const t = useTranslations('common.language');
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [, startTransition] = useTransition();
  return (
    <Segmented<AppLocale>
      label={t('label')}
      value={locale}
      onValueChange={(next) => {
        const query = Object.fromEntries(searchParams.entries());
        startTransition(() => {
          router.replace({ pathname, query }, { locale: next, scroll: false });
        });
      }}
      options={[
        { value: 'vi', label: t('vi') },
        { value: 'en', label: t('en') },
      ]}
      className={className}
    />
  );
}
