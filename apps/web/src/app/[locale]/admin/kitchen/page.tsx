import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { KitchenBoard } from '@/features/kitchen';
import { getKitchen } from '@/features/kitchen/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.titles');
  return { title: t('kitchen') };
}

export default async function KitchenPage() {
  const { orders, settings } = await getKitchen();
  return <KitchenBoard initialOrders={orders} initialSettings={settings} />;
}
