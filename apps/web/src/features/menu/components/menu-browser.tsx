'use client';

import { type Category, type Dish, formatMoney } from '@servo/contracts';
import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { CartBar } from '@/components/ui/cart-bar';
import { ChoiceChips } from '@/components/ui/choice-chips';
import { EmptyState } from '@/components/ui/feedback';
import { useCart } from '@/core/cart';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useMenuCatalog } from '../api/use-menu-catalog';
import { cartSubtotal } from '@/lib/cart-math';
import { dishName } from '@/lib/dish-name';
import { DishGrid, DishGridSkeleton } from './dish-grid';

const ALL = 'all';

export interface MenuBrowserProps {
  categories: readonly Category[];
  dishes: readonly Dish[];
  /** Category slug from `?category=`; unknown / missing = all dishes. */
  activeSlug: string | null;
}

/** Category chips + dish grid + floating cart bar (website `/menu`). */
export function MenuBrowser({ categories, dishes, activeSlug }: MenuBrowserProps) {
  const locale = useLocale();
  const t = useTranslations('menu');
  const tc = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const cart = useCart('web');
  const { byId } = useMenuCatalog(dishes);

  const active = categories.find((c) => c.slug === activeSlug);
  const value = active?.slug ?? ALL;
  const visible = active ? dishes.filter((d) => d.categoryId === active.id) : dishes;
  const subtotal = cartSubtotal(cart.lines, byId);

  return (
    <div className="flex flex-col gap-5">
      <ChoiceChips
        label={t('categories')}
        scroll
        value={value}
        onValueChange={(slug) => {
          startTransition(() => {
            router.replace(slug === ALL ? pathname : `${pathname}?category=${slug}`, {
              scroll: false,
            });
          });
        }}
        options={[
          { value: ALL, label: tc('all') },
          ...categories.map((c) => ({ value: c.slug, label: dishName(c, locale) })),
        ]}
      />
      <div aria-busy={pending || undefined} aria-live="polite">
        {pending ? (
          <DishGridSkeleton count={Math.min(8, Math.max(4, visible.length))} />
        ) : (
          <DishGrid dishes={visible} empty={<EmptyState title={t('empty')} />} />
        )}
      </div>
      {cart.count > 0 ? (
        <CartBar
          count={cart.count}
          label={t('viewCart')}
          amount={formatMoney(subtotal, locale)}
          onClick={() => {
            router.push('/cart');
          }}
        />
      ) : null}
    </div>
  );
}
