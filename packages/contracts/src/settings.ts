import { z } from 'zod';
import { MoneySchema } from './common';
import { SlotSchema } from './reservations';

export const KitchenSettingsSchema = z.object({
  lateThresholdMinutes: z.number().int().min(1).max(120),
});
export type KitchenSettings = z.infer<typeof KitchenSettingsSchema>;

export const RestaurantInfoSchema = z.object({
  name: z.string(),
  openTime: SlotSchema,
  closeTime: SlotSchema,
  addressVi: z.string(),
  addressEn: z.string(),
  hotline: z.string(),
  vatRate: z.number().min(0).max(0.3),
  deliveryFee: MoneySchema,
  deliveryRadiusKm: z.number().int(),
  reservationSlots: z.array(SlotSchema),
  reservationHoldMinutes: z.number().int(),
});
export type RestaurantInfo = z.infer<typeof RestaurantInfoSchema>;

export const UpdateRestaurantInfoRequestSchema = RestaurantInfoSchema.partial();
export type UpdateRestaurantInfoRequest = z.infer<typeof UpdateRestaurantInfoRequestSchema>;
