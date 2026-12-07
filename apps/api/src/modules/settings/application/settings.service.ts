import { Inject, Injectable } from '@nestjs/common';
import {
  type KitchenSettings,
  KitchenSettingsSchema,
  type RestaurantInfo,
  RestaurantInfoSchema,
  type UpdateRestaurantInfoRequest,
} from '@servo/contracts';
import { CacheService } from '@/core/cache/cache.service';
import {
  DEFAULT_KITCHEN_SETTINGS,
  DEFAULT_RESTAURANT_INFO,
  normalizeSlots,
  SettingKey,
} from '../domain/settings';
import {
  type RestaurantSettingsReader,
  SETTINGS_REPOSITORY,
  type SettingsRepository,
} from './settings.port';

const CACHE_TTL_SECONDS = 300;
const cacheKey = (key: SettingKey) => `settings:${key}`;

/** Reads (cached) and updates restaurant + kitchen settings. Stored values are merged over defaults. */
@Injectable()
export class SettingsService implements RestaurantSettingsReader {
  constructor(
    @Inject(SETTINGS_REPOSITORY) private readonly repo: SettingsRepository,
    private readonly cache: CacheService,
  ) {}

  getRestaurant(): Promise<RestaurantInfo> {
    return this.cache.wrap(cacheKey(SettingKey.RESTAURANT), CACHE_TTL_SECONDS, async () => {
      const stored = await this.repo.find(SettingKey.RESTAURANT);
      const merged = RestaurantInfoSchema.safeParse({
        ...DEFAULT_RESTAURANT_INFO,
        ...asObject(stored),
      });
      return merged.success ? merged.data : DEFAULT_RESTAURANT_INFO;
    });
  }

  getKitchen(): Promise<KitchenSettings> {
    return this.cache.wrap(cacheKey(SettingKey.KITCHEN), CACHE_TTL_SECONDS, async () => {
      const stored = await this.repo.find(SettingKey.KITCHEN);
      const merged = KitchenSettingsSchema.safeParse({
        ...DEFAULT_KITCHEN_SETTINGS,
        ...asObject(stored),
      });
      return merged.success ? merged.data : DEFAULT_KITCHEN_SETTINGS;
    });
  }

  async updateRestaurant(patch: UpdateRestaurantInfoRequest): Promise<RestaurantInfo> {
    const current = await this.getRestaurant();
    const next: RestaurantInfo = RestaurantInfoSchema.parse({
      ...current,
      ...patch,
      ...(patch.reservationSlots
        ? { reservationSlots: normalizeSlots(patch.reservationSlots) }
        : {}),
    });
    await this.repo.save(SettingKey.RESTAURANT, next);
    await this.cache.del(cacheKey(SettingKey.RESTAURANT));
    return next;
  }

  async updateKitchen(value: KitchenSettings): Promise<KitchenSettings> {
    await this.repo.save(SettingKey.KITCHEN, { ...value });
    await this.cache.del(cacheKey(SettingKey.KITCHEN));
    return value;
  }
}

const asObject = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
