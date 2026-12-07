import { type Notification } from '@servo/contracts';
import { type StoredNotification } from '../domain/notification';

/** Domain notification → API / realtime payload (`NotificationSchema`). */
export const toNotificationDto = (n: StoredNotification): Notification => ({
  id: n.id,
  type: n.type,
  params: n.params,
  link: n.link,
  readAt: n.readAt?.toISOString() ?? null,
  createdAt: n.createdAt.toISOString(),
});
