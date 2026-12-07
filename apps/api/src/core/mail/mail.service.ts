import { Injectable, Logger } from '@nestjs/common';
import { QueueName, QueueUnavailableError } from '@/core/queue/queue.constants';
import { QueueService } from '@/core/queue/queue.service';
import { MailTransport } from './mail-transport';
import { type MailMessage } from './mail.types';

/**
 * Entry point for sending mail: enqueues a job on the `mail` queue (retried by BullMQ).
 * When Redis is unreachable it degrades to a fire-and-forget direct send so local
 * development without Redis still reaches Mailpit.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly queue: QueueService,
    private readonly transport: MailTransport,
  ) {}

  async send(message: MailMessage): Promise<void> {
    try {
      await this.queue.add(QueueName.MAIL, message.template, message);
    } catch (error) {
      if (!(error instanceof QueueUnavailableError)) throw error;
      this.logger.warn(`${error.message}; sending "${message.template}" directly`);
      this.transport.deliver(message).catch((sendError: unknown) => {
        this.logger.error(`direct send of "${message.template}" failed: ${String(sendError)}`);
      });
    }
  }
}
