import { type NotificationChannel, type NotificationType, type Role } from '@servo/contracts';
import { type NotificationParams, type Recipient, type StoredNotification } from './notification';
import { type PreferenceOverride } from './preferences';

export interface NotificationPage {
  items: StoredNotification[];
  nextCursorId: string | null;
}

export interface NotificationRepository {
  createMany(
    rows: {
      id: string;
      userId: string;
      type: NotificationType;
      params: NotificationParams;
      link: string | null;
    }[],
  ): Promise<void>;
  findById(id: string): Promise<StoredNotification | null>;
  list(
    userId: string,
    options: { unread?: boolean; afterId?: string; limit: number },
  ): Promise<NotificationPage>;
  unreadCount(userId: string): Promise<number>;
  markRead(userId: string, id: string, at: Date): Promise<boolean>;
  markAllRead(userId: string, at: Date): Promise<void>;
}

export interface RecipientDirectory {
  /** Active users matching the ids and/or roles, with their preferences. */
  resolve(userIds: readonly string[], roles: readonly Role[]): Promise<Recipient[]>;
  findOne(userId: string): Promise<Recipient | null>;
}

export interface PreferenceRepository {
  overrides(userId: string): Promise<PreferenceOverride[]>;
  upsert(
    userId: string,
    prefs: { type: NotificationType; channel: NotificationChannel; enabled: boolean }[],
  ): Promise<void>;
}

export interface StoredPushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushSubscriptionRepository {
  upsert(sub: {
    id: string;
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    userAgent: string | null;
  }): Promise<void>;
  remove(userId: string, endpoint: string): Promise<void>;
  removeById(id: string): Promise<void>;
  listByUser(userId: string): Promise<StoredPushSubscription[]>;
  touch(id: string, at: Date): Promise<void>;
}

export const NOTIFICATION_REPOSITORY = Symbol('NotificationRepository');
export const RECIPIENT_DIRECTORY = Symbol('RecipientDirectory');
export const PREFERENCE_REPOSITORY = Symbol('PreferenceRepository');
export const PUSH_SUBSCRIPTION_REPOSITORY = Symbol('PushSubscriptionRepository');
