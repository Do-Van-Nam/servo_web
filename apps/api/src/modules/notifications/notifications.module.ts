import { Global, Module } from '@nestjs/common';
import { AppConfig } from '@/core/config/app-config';
import { NOTIFIER } from '@/core/notify/notifier.port';
import { DispatchNotificationUseCase } from './application/dispatch-notification.use-case';
import {
  NotificationInbox,
  NotificationPreferences,
  PushSubscriptions,
} from './application/notification.use-cases';
import { NotifyService } from './application/notify.service';
import { DISPATCH_QUEUE, PUSH_SETTINGS, type PushSettings } from './application/ports';
import { NOTIFICATION_CHANNELS, type NotificationChannelAdapter } from './domain/notification';
import {
  NOTIFICATION_REPOSITORY,
  PREFERENCE_REPOSITORY,
  PUSH_SUBSCRIPTION_REPOSITORY,
  RECIPIENT_DIRECTORY,
} from './domain/repositories';
import { EmailChannel, InAppChannel, WebPushChannel } from './infrastructure/channels';
import { BullDispatchQueue, NotificationProcessor } from './infrastructure/notification-queue';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository';
import { PrismaPreferenceRepository } from './infrastructure/prisma-preference.repository';
import { PrismaPushSubscriptionRepository } from './infrastructure/prisma-push-subscription.repository';
import { PrismaRecipientDirectory } from './infrastructure/prisma-recipient-directory';
import {
  NotificationPrefsController,
  NotificationsController,
  PushController,
} from './presentation/notifications.controller';

/** Global so any feature can `@Inject(NOTIFIER)` (see core/notify/notifier.port.ts). */
@Global()
@Module({
  controllers: [NotificationsController, NotificationPrefsController, PushController],
  providers: [
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },
    { provide: RECIPIENT_DIRECTORY, useClass: PrismaRecipientDirectory },
    { provide: PREFERENCE_REPOSITORY, useClass: PrismaPreferenceRepository },
    { provide: PUSH_SUBSCRIPTION_REPOSITORY, useClass: PrismaPushSubscriptionRepository },
    { provide: DISPATCH_QUEUE, useClass: BullDispatchQueue },
    {
      provide: PUSH_SETTINGS,
      inject: [AppConfig],
      useFactory: (config: AppConfig): PushSettings => ({
        enabled: config.webPushEnabled,
        publicKey: config.env.VAPID_PUBLIC_KEY ?? null,
      }),
    },
    InAppChannel,
    EmailChannel,
    WebPushChannel,
    {
      provide: NOTIFICATION_CHANNELS,
      inject: [InAppChannel, EmailChannel, WebPushChannel],
      useFactory: (...channels: NotificationChannelAdapter[]): NotificationChannelAdapter[] =>
        channels,
    },
    DispatchNotificationUseCase,
    NotifyService,
    { provide: NOTIFIER, useExisting: NotifyService },
    NotificationProcessor,
    NotificationInbox,
    NotificationPreferences,
    PushSubscriptions,
  ],
  exports: [NOTIFIER],
})
export class NotificationsModule {}
