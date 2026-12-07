'use client';

import { type ReactNode } from 'react';
import { SiteHeader } from '@/components/layout/site-header';
import { useCart } from '../hooks/use-cart';

/** Site header wired to the website cart count. */
export function CartAwareSiteHeader({ userSlot }: { userSlot?: ReactNode }) {
  const { count } = useCart('web');
  return <SiteHeader cartCount={count} userSlot={userSlot} />;
}
