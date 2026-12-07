import { useTranslations } from 'next-intl';
import { type ReactNode } from 'react';
import { LocaleToggle } from '@/components/ui/locale-toggle';

export interface QrShellProps {
  /** "Bàn B04 · Trong nhà". */
  where: string;
  /** Tabs row under the header (Thực đơn / Món đã gọi). */
  tabs?: ReactNode;
  children: ReactNode;
}

/** 440px mobile frame for table QR ordering with a sticky header. */
export function QrShell({ where, tabs, children }: QrShellProps) {
  const t = useTranslations('common');
  return (
    <div className="relative mx-auto flex min-h-dvh max-w-qr flex-col border-x border-subtle bg-app">
      <header className="sticky top-0 z-10 flex flex-col gap-3 border-b border-subtle bg-app px-4.5 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="text-section font-extrabold tracking-snug">{t('appName')}</div>
            <div className="truncate text-caption text-secondary">{where}</div>
          </div>
          <LocaleToggle />
        </div>
        {tabs}
      </header>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}
