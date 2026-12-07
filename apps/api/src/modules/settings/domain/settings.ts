import { DEFAULT_VAT_RATE, type KitchenSettings, type RestaurantInfo } from '@servo/contracts';

export const SettingKey = { RESTAURANT: 'restaurant', KITCHEN: 'kitchen' } as const;
export type SettingKey = (typeof SettingKey)[keyof typeof SettingKey];

/** Used until a manager saves settings (values from the design prototype). */
export const DEFAULT_RESTAURANT_INFO: RestaurantInfo = {
  name: 'Servo',
  openTime: '10:00',
  closeTime: '22:00',
  addressVi: 'Quận 1, TP. Hồ Chí Minh',
  addressEn: 'District 1, Ho Chi Minh City',
  hotline: '028 3822 0000',
  vatRate: DEFAULT_VAT_RATE,
  deliveryFee: 25_000,
  deliveryRadiusKm: 5,
  reservationSlots: [
    '11:00',
    '11:30',
    '12:00',
    '12:30',
    '13:00',
    '17:30',
    '18:00',
    '18:30',
    '19:00',
    '19:30',
    '20:00',
    '20:30',
  ],
  reservationHoldMinutes: 120,
};

export const DEFAULT_KITCHEN_SETTINGS: KitchenSettings = { lateThresholdMinutes: 15 };

/** Keeps reservation slots unique and chronological. */
export function normalizeSlots(slots: readonly string[]): string[] {
  return [...new Set(slots)].sort();
}
