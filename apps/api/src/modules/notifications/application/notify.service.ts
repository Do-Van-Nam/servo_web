import { Inject, Injectable, Logger } from '@nestjs/common';
import { uuidv7 } from 'uuidv7';
import { type Notifier, type NotifyCommand } from '@/core/notify/notifier.port';
import { QueueUnavailableError } from '@/core/queue/queue.constants';
import { resolveChannels } from '../domain/preferences';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
  RECIPIENT_DIRECTORY,
  type RecipientDirectory,
} from '../domain/repositories';
import { DispatchNotificationUseCase } from './dispatch-notification.use-case';
import {
  DISPATCH_QUEUE,
  type DispatchJob,
  type DispatchQueue,
  PUSH_SETTINGS,
  type PushSettings,
} from './ports';

/**
 * `Notifier` implementation: stores one row per recipient (the in-app history), then fans out
 * each enabled channel as its own queue job. Never throws: notification problems must not
 * fail the business operation that raised them.
 */
@Injectable()
export class NotifyService implements Notifier {
  private readonly logger = new Logger(NotifyService.name);

  constructor(
    @Inject(RECIPIENT_DIRECTORY) private readonly recipients: RecipientDirectory,
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepository,
    @Inject(DISPATCH_QUEUE) private readonly queue: DispatchQueue,
    @Inject(PUSH_SETTINGS) private readonly push: PushSettings,
    private readonly dispatcher: DispatchNotificationUseCase,
  ) {}

  async notify(command: NotifyCommand): Promise<void> {
    try {
      await this.run(command);
    } catch (error) {
      this.logger.error(`notify ${command.type} failed: ${(error as Error).message}`);
    }
  }

  private async run(command: NotifyCommand): Promise<void> {
    const recipients = await this.recipients.resolve(
      command.recipients.userIds ?? [],
      command.recipients.roles ?? [],
    );
    if (recipients.length === 0) return;

    const rows = recipients.map((r) => ({
      id: uuidv7(),
      userId: r.id,
      type: command.type,
      params: command.params,
      link: command.link ?? null,
    }));
    await this.notifications.createMany(rows);

    const jobs: DispatchJob[] = rows.flatMap((row, i) => {
      const recipient = recipients[i];
      if (!recipient) return [];
      return resolveChannels(command.type, recipient.overrides, {
        canPush: this.push.enabled && recipient.pushSubscriptions > 0,
        canEmail: recipient.email.length > 0,
      }).map((channel) => ({ notificationId: row.id, channel }));
    });
    await Promise.all(jobs.map((job) => this.enqueue(job)));
  }

  private async enqueue(job: DispatchJob): Promise<void> {
    try {
      await this.queue.enqueue(job);
    } catch (error) {
      if (!(error instanceof QueueUnavailableError)) throw error;
      // Redis down: deliver inline (best effort, no retries).
      await this.dispatcher.execute(job).catch((deliveryError: unknown) => {
        this.logger.warn(
          `inline ${job.channel} delivery failed: ${(deliveryError as Error).message}`,
        );
      });
    }
  }
}
