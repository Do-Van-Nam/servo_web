import { Inject, Injectable } from '@nestjs/common';
import {
  ErrorCode,
  type NotificationPref,
  type NotificationQuery,
  type PushSubscriptionRequest,
  type VapidKey,
} from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { AppError } from '@/core/errors/app-error';
import { decodeOptionalCursor, encodeCursor } from '@/core/pagination/cursor';
import { type StoredNotification } from '../domain/notification';
import { ALL_CHANNELS, effectivePreferences } from '../domain/preferences';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
  PREFERENCE_REPOSITORY,
  type PreferenceRepository,
  PUSH_SUBSCRIPTION_REPOSITORY,
  type PushSubscriptionRepository,
} from '../domain/repositories';
import { PUSH_SETTINGS, type PushSettings } from './ports';

@Injectable()
export class NotificationInbox {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async list(
    userId: string,
    query: NotificationQuery,
  ): Promise<{ items: StoredNotification[]; nextCursor: string | null }> {
    const cursor = decodeOptionalCursor(query.cursor);
    const page = await this.notifications.list(userId, {
      ...(query.unread !== undefined ? { unread: query.unread } : {}),
      ...(cursor ? { afterId: cursor.id } : {}),
      limit: query.limit,
    });
    return {
      items: page.items,
      nextCursor: page.nextCursorId ? encodeCursor({ id: page.nextCursorId }) : null,
    };
  }

  unreadCount(userId: string): Promise<number> {
    return this.notifications.unreadCount(userId);
  }

  async markRead(userId: string, id: string): Promise<number> {
    const found = await this.notifications.markRead(userId, id, this.clock.now());
    if (!found) throw new AppError(ErrorCode.NOT_FOUND, 'Notification not found');
    return this.notifications.unreadCount(userId);
  }

  async markAllRead(userId: string): Promise<number> {
    await this.notifications.markAllRead(userId, this.clock.now());
    return 0;
  }
}

@Injectable()
export class NotificationPreferences {
  constructor(@Inject(PREFERENCE_REPOSITORY) private readonly prefs: PreferenceRepository) {}

  async get(userId: string): Promise<NotificationPref[]> {
    return effectivePreferences(await this.prefs.overrides(userId));
  }

  async update(userId: string, items: readonly NotificationPref[]): Promise<NotificationPref[]> {
    const rows = items.flatMap((item) =>
      ALL_CHANNELS.map((channel) => ({
        type: item.type,
        channel,
        enabled: item.channels[channel],
      })),
    );
    await this.prefs.upsert(userId, rows);
    return this.get(userId);
  }
}

@Injectable()
export class PushSubscriptions {
  constructor(
    @Inject(PUSH_SUBSCRIPTION_REPOSITORY) private readonly subs: PushSubscriptionRepository,
    @Inject(PUSH_SETTINGS) private readonly settings: PushSettings,
  ) {}

  vapidKey(): VapidKey {
    return {
      enabled: this.settings.enabled,
      publicKey: this.settings.enabled ? this.settings.publicKey : null,
    };
  }

  subscribe(
    userId: string,
    input: PushSubscriptionRequest,
    userAgent: string | null,
  ): Promise<void> {
    return this.subs.upsert({
      id: uuidv7(),
      userId,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: userAgent?.slice(0, 300) ?? null,
    });
  }

  unsubscribe(userId: string, endpoint: string): Promise<void> {
    return this.subs.remove(userId, endpoint);
  }
}
