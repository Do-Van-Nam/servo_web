import { Injectable } from '@nestjs/common';
import {
  type JobHandler,
  QueueName,
  QueueProcessor,
  type QueueJob,
} from '@/core/queue/queue.constants';
import { MailTransport } from './mail-transport';
import { type MailMessage } from './mail.types';

@Injectable()
@QueueProcessor({ queue: QueueName.MAIL, concurrency: 5 })
export class MailProcessor implements JobHandler<MailMessage> {
  constructor(private readonly transport: MailTransport) {}

  handle(job: QueueJob<MailMessage>): Promise<void> {
    return this.transport.deliver(job.data);
  }
}
