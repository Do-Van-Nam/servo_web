import { type KitchenSettings, type RestaurantInfo } from '@servo/contracts';
import { type SettingKey } from '../domain/settings';

/** Persistence port for key/value JSON settings. */
export interface SettingsRepository {
  find(key: SettingKey): Promise<unknown>;
  save(key: SettingKey, value: Record<string, unknown>): Promise<void>;
}
export const SETTINGS_REPOSITORY = Symbol('SettingsRepository');

/** Read side exported to other modules (VAT, delivery fee, kitchen threshold, slots). */
export interface RestaurantSettingsReader {
  getRestaurant(): Promise<RestaurantInfo>;
  getKitchen(): Promise<KitchenSettings>;
}
export const RESTAURANT_SETTINGS = Symbol('RestaurantSettingsReader');
