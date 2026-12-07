import { NotificationChannel, NotificationType } from '@servo/contracts';

const EMAIL_BY_DEFAULT: ReadonlySet<NotificationType> = new Set([
  NotificationType.ACCOUNT_SECURITY,
  NotificationType.RESERVATION_CREATED,
]);

const PUSH_BY_DEFAULT: ReadonlySet<NotificationType> = new Set([
  NotificationType.ORDER_READY,
  NotificationType.ORDER_LATE,
  NotificationType.TABLE_CALL_STAFF,
  NotificationType.TABLE_BILL_REQUESTED,
]);

export const ALL_TYPES = Object.values(NotificationType);
export const ALL_CHANNELS = Object.values(NotificationChannel);

/** Defaults when the user has no stored override (only overrides are persisted). */
export function defaultChannelEnabled(
  type: NotificationType,
  channel: NotificationChannel,
): boolean {
  switch (channel) {
    case NotificationChannel.IN_APP:
      return true;
    case NotificationChannel.EMAIL:
      return EMAIL_BY_DEFAULT.has(type);
    case NotificationChannel.PUSH:
      return PUSH_BY_DEFAULT.has(type);
  }
}

export interface PreferenceOverride {
  type: NotificationType;
  channel: NotificationChannel;
  enabled: boolean;
}

export function isChannelEnabled(
  type: NotificationType,
  channel: NotificationChannel,
  overrides: readonly PreferenceOverride[],
): boolean {
  const override = overrides.find((o) => o.type === type && o.channel === channel);
  return override ? override.enabled : defaultChannelEnabled(type, channel);
}

/** Effective matrix type × channel for the settings screen. */
export function effectivePreferences(
  overrides: readonly PreferenceOverride[],
): { type: NotificationType; channels: Record<NotificationChannel, boolean> }[] {
  return ALL_TYPES.map((type) => ({
    type,
    channels: {
      IN_APP: isChannelEnabled(type, NotificationChannel.IN_APP, overrides),
      EMAIL: isChannelEnabled(type, NotificationChannel.EMAIL, overrides),
      PUSH: isChannelEnabled(type, NotificationChannel.PUSH, overrides),
    },
  }));
}

export interface DeliveryCapabilities {
  /** The user has at least one push subscription and web push is configured. */
  canPush: boolean;
  /** The user has a deliverable email address. */
  canEmail: boolean;
}

/** Channels a notification of `type` goes out on for one recipient. */
export function resolveChannels(
  type: NotificationType,
  overrides: readonly PreferenceOverride[],
  capabilities: DeliveryCapabilities,
): NotificationChannel[] {
  return ALL_CHANNELS.filter((channel) => {
    if (!isChannelEnabled(type, channel, overrides)) return false;
    if (channel === NotificationChannel.PUSH) return capabilities.canPush;
    if (channel === NotificationChannel.EMAIL) return capabilities.canEmail;
    return true;
  });
}
