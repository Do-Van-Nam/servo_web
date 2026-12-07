'use client';

import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { Segmented } from './segmented';

const subscribe = () => () => undefined;

/** Dark / Light segmented switch (design header). Renders the default until hydrated. */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations('common.theme');
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const value = hydrated && resolvedTheme === 'light' ? 'light' : 'dark';
  return (
    <Segmented
      label={t('label')}
      value={value}
      onValueChange={setTheme}
      options={[
        { value: 'dark', label: t('dark') },
        { value: 'light', label: t('light') },
      ]}
      className={className}
    />
  );
}
