import { Inject, Injectable, Logger } from '@nestjs/common';
import { NotificationChannel, RealtimeEvent, type WebPushPayload } from '@servo/contracts';
import webpush, { WebPushError } from 'web-push';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { AppConfig } from '@/core/config/app-config';
import { MailService } from '@/core/mail/mail.service';
import { RealtimeService, Topics } from '@/core/realtime/realtime.service';
import { toNotificationDto } from '../application/notification.presenter';
import { type DeliveryContext, type NotificationChannelAdapter } from '../domain/notification';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
  PUSH_SUBSCRIPTION_REPOSITORY,
  type PushSubscriptionRepository,
} from '../domain/repositories';
import { localizedPath, renderNotificationText } from './notification-messages';

/** Pushes `notification.created` (+ unread count) to the user's open SSE streams. */
@Injectable()
export class InAppChannel implements NotificationChannelAdapter {
  readonly channel = NotificationChannel.IN_APP;

  constructor(
    private readonly realtime: RealtimeService,
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepository,
  ) {}

  async deliver({ notification, recipient }: DeliveryContext): Promise<void> {
    const unread = await this.notifications.unreadCount(recipient.id);
    await this.realtime.publish(Topics.user(recipient.id), RealtimeEvent.NOTIFICATION_CREATED, {
      notification: toNotificationDto(notification),
      unread,
    });
  }
}

@Injectable()
export class EmailChannel implements NotificationChannelAdapter {
  readonly channel = NotificationChannel.EMAIL;

  constructor(
    private readonly mail: MailService,
    private readonly config: AppConfig,
  ) {}

  async deliver({ notification, recipient }: DeliveryContext): Promise<void> {
    const text = renderNotificationText(notification.type, notification.params, recipient.locale);
    const base = this.config.env.WEB_PUBLIC_URL.replace(/\/+$/, '');
    await this.mail.send({
      template: 'notification',
      to: recipient.email,
      locale: recipient.locale,
      props: { ...text, url: `${base}${localizedPath(notification.link, recipient.locale)}` },
    });
  }
}

const GONE_STATUSES = new Set([404, 410]);

/** Web Push (VAPID). Expired subscriptions (404/410) are deleted. */
@Injectable()
export class WebPushChannel implements NotificationChannelAdapter {
  readonly channel = NotificationChannel.PUSH;
  private readonly logger = new Logger(WebPushChannel.name);
  private readonly enabled: boolean;

  constructor(
    config: AppConfig,
    @Inject(PUSH_SUBSCRIPTION_REPOSITORY) private readonly subs: PushSubscriptionRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {
    this.enabled = config.webPushEnabled;
    const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = config.env;
    if (this.enabled && VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
      webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    }
  }

  async deliver({ notification, recipient }: DeliveryContext): Promise<void> {
    if (!this.enabled) return;
    const text = renderNotificationText(notification.type, notification.params, recipient.locale);
    const payload: WebPushPayload = {
      id: notification.id,
      type: notification.type,
      ...text,
      url: localizedPath(notification.link, recipient.locale),
    };
    const body = JSON.stringify(payload);
    for (const sub of await this.subs.listByUser(recipient.id)) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          body,
          { TTL: 3_600, urgency: 'high' },
        );
        await this.subs.touch(sub.id, this.clock.now());
      } catch (error) {
        if (error instanceof WebPushError && GONE_STATUSES.has(error.statusCode)) {
          await this.subs.removeById(sub.id);
        } else {
          this.logger.warn(`push to ${sub.id} failed: ${(error as Error).message}`);
        }
      }
    }
  }
}
