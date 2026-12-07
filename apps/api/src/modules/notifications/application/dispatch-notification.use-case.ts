import { Inject, Injectable, Logger } from '@nestjs/common';
import { NOTIFICATION_CHANNELS, type NotificationChannelAdapter } from '../domain/notification';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
  RECIPIENT_DIRECTORY,
  type RecipientDirectory,
} from '../domain/repositories';
import { type DispatchJob } from './ports';

/** Delivers one notification on one channel (one queue job = one channel, retried alone). */
@Injectable()
export class DispatchNotificationUseCase {
  private readonly logger = new Logger(DispatchNotificationUseCase.name);

  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepository,
    @Inject(RECIPIENT_DIRECTORY) private readonly recipients: RecipientDirectory,
    @Inject(NOTIFICATION_CHANNELS) private readonly channels: readonly NotificationChannelAdapter[],
  ) {}

  async execute(job: DispatchJob): Promise<void> {
    const notification = await this.notifications.findById(job.notificationId);
    if (!notification) return;
    const recipient = await this.recipients.findOne(notification.userId);
    if (!recipient) return;
    const adapter = this.channels.find((c) => c.channel === job.channel);
    if (!adapter) {
      this.logger.warn(`no adapter for channel ${job.channel}`);
      return;
    }
    await adapter.deliver({ notification, recipient });
  }
}
