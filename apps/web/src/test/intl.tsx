import { render, type RenderOptions } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { type ReactElement, type ReactNode } from 'react';
import en from '../../messages/en.json';
import vi from '../../messages/vi.json';

/** Render inside next-intl with the real catalogs (Vietnamese by default); survives `rerender`. */
export function renderWithIntl(
  ui: ReactElement,
  { locale = 'vi', ...options }: Omit<RenderOptions, 'wrapper'> & { locale?: 'vi' | 'en' } = {},
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <NextIntlClientProvider
        locale={locale}
        messages={locale === 'vi' ? vi : en}
        timeZone="Asia/Ho_Chi_Minh"
      >
        {children}
      </NextIntlClientProvider>
    );
  }
  return render(ui, { wrapper: Wrapper, ...options });
}
