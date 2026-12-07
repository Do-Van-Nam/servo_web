import { z } from 'zod';
import { CursorQuerySchema, IdSchema, IsoDateTimeSchema } from './common';
import { NotificationChannelSchema, NotificationTypeSchema } from './enums';

/**
 * Notification text is stored as an i18n key + params so it renders in the reader's language.
 * Keys live under `notifications.<type>.title|body` in the web messages.
 */
export const NotificationSchema = z.object({
  id: IdSchema,
  type: NotificationTypeSchema,
  params: z.record(z.string(), z.union([z.string(), z.number()])),
  /** Relative web path opened on click, e.g. `/admin/kitchen`. */
  link: z.string().nullable(),
  readAt: IsoDateTimeSchema.nullable(),
  createdAt: IsoDateTimeSchema,
});
export type Notification = z.infer<typeof NotificationSchema>;

export const NotificationQuerySchema = CursorQuerySchema.extend({
  unread: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});
export type NotificationQuery = z.infer<typeof NotificationQuerySchema>;

export const UnreadCountSchema = z.object({ count: z.number().int() });
export type UnreadCount = z.infer<typeof UnreadCountSchema>;

export const NotificationPrefSchema = z.object({
  type: NotificationTypeSchema,
  channels: z.record(NotificationChannelSchema, z.boolean()),
});
export type NotificationPref = z.infer<typeof NotificationPrefSchema>;

export const NotificationPrefsSchema = z.object({ items: z.array(NotificationPrefSchema) });
export type NotificationPrefs = z.infer<typeof NotificationPrefsSchema>;

export const PushSubscriptionRequestSchema = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});
export type PushSubscriptionRequest = z.infer<typeof PushSubscriptionRequestSchema>;

export const UnsubscribePushRequestSchema = z.object({ endpoint: z.url() });
export type UnsubscribePushRequest = z.infer<typeof UnsubscribePushRequestSchema>;

export const VapidKeySchema = z.object({ enabled: z.boolean(), publicKey: z.string().nullable() });
export type VapidKey = z.infer<typeof VapidKeySchema>;

/** Payload shown by the service worker (`push` event). */
export const WebPushPayloadSchema = z.object({
  id: IdSchema,
  type: NotificationTypeSchema,
  title: z.string(),
  body: z.string(),
  url: z.string(),
});
export type WebPushPayload = z.infer<typeof WebPushPayloadSchema>;
