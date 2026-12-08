import { SiteFooter } from '@/components/layout/site-footer';
import { getRestaurantInfo } from '@/core/restaurant/restaurant-info';
import { AccountButton } from '@/features/auth';
import { CartAwareSiteHeader } from '@/features/cart';
import { NotificationBell } from '@/features/notifications';

/** Customer website chrome: sticky header (cart badge, account), content, footer. */
export default async function SiteLayout({ children }: LayoutProps<'/[locale]'>) {
  const info = await getRestaurantInfo();
  return (
    <>
      <CartAwareSiteHeader userSlot={<AccountButton bell={<NotificationBell />} />} />
      <main id="main">{children}</main>
      <SiteFooter hours={info ? { open: info.openTime, close: info.closeTime } : null} />
    </>
  );
}
