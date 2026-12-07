'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode } from 'react';
import { LocaleToggle } from '@/components/ui/locale-toggle';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', key: 'home' },
  { href: '/menu', key: 'menu' },
  { href: '/book', key: 'book' },
  { href: '/orders', key: 'myOrders' },
] as const;

export interface SiteHeaderProps {
  /** Number of items in the cart badge (the cart lives in the `cart` feature). */
  cartCount: number;
  /** Right-most slot: user menu or sign-in link. */
  userSlot?: ReactNode;
}

const isActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

/** Sticky customer-site header: logo + tagline, pill nav, theme, language, cart button. */
export function SiteHeader({ cartCount, userSlot }: SiteHeaderProps) {
  const t = useTranslations();
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-subtle bg-app">
      <div className="mx-auto flex max-w-site flex-wrap items-center gap-x-5 gap-y-3 px-6 py-3.5">
        <Link href="/" className="focus-ring flex items-baseline gap-2 rounded-xs text-primary">
          <span className="text-title">{t('common.appName')}</span>
          <span className="text-caption font-semibold text-secondary">{t('common.tagline')}</span>
        </Link>
        <nav
          aria-label={t('nav.main')}
          className="no-scrollbar flex flex-auto gap-1 overflow-x-auto"
        >
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'focus-ring whitespace-nowrap rounded-pill px-4 py-2.5 text-body-sm font-semibold transition-colors',
                  active ? 'bg-surface-2 text-primary' : 'text-secondary hover:text-primary',
                )}
              >
                {t(`nav.${item.key}`)}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LocaleToggle />
          {userSlot}
          <Link
            href="/cart"
            aria-label={t('nav.cartWithCount', { count: cartCount })}
            className="focus-ring flex items-center gap-2 whitespace-nowrap rounded-pill bg-inverse px-4 py-2.5 text-ui font-bold text-on-inverse"
          >
            <span aria-hidden>{t('nav.cart')}</span>
            <span
              aria-hidden
              className="flex h-5.5 min-w-5.5 items-center justify-center rounded-pill bg-accent px-1.5 text-caption font-extrabold text-on-accent tabular"
            >
              {cartCount}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
