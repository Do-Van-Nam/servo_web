import 'server-only';

import {
  getOrdersListUrl,
  getSettingsGetKitchenUrl,
  type KitchenSettingsDtoOutput,
  type OrderPageDtoOutput,
} from '@servo/api-client';
import { serverFetch } from '@/core/http/server';
import { KITCHEN_COLUMNS } from '../lib/kitchen';

/** Active kitchen orders + late threshold for SSR (same params as the client query). */
export async function getKitchen(): Promise<{
  orders: OrderPageDtoOutput;
  settings: KitchenSettingsDtoOutput;
}> {
  const [orders, settings] = await Promise.all([
    serverFetch<OrderPageDtoOutput>(getOrdersListUrl({ status: [...KITCHEN_COLUMNS], limit: 100 })),
    serverFetch<KitchenSettingsDtoOutput>(getSettingsGetKitchenUrl()),
  ]);
  return { orders, settings };
}
