import { type Locale, type NotificationChannel, type NotificationType } from '@servo/contracts';
import { type PreferenceOverride } from './preferences';

export type NotificationParams = Record<string, string | number>;

export interface StoredNotification {
  id: string;
  userId: string;
  type: NotificationType;
  params: NotificationParams;
  link: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface Recipient {
  id: string;
  email: string;
  locale: Locale;
  overrides: PreferenceOverride[];
  pushSubscriptions: number;
}

export interface DeliveryContext {
  notification: StoredNotification;
  recipient: Pick<Recipient, 'id' | 'email' | 'locale'>;
}

/** Port: one delivery channel (in-app SSE, email, web push). */
export interface NotificationChannelAdapter {
  readonly channel: NotificationChannel;
  deliver(context: DeliveryContext): Promise<void>;
}

export const NOTIFICATION_CHANNELS = Symbol('NotificationChannels');
