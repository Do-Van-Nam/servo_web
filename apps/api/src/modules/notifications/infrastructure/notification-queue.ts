import { Injectable } from '@nestjs/common';
import {
  type JobHandler,
  QueueName,
  QueueProcessor,
  type QueueJob,
} from '@/core/queue/queue.constants';
import { QueueService } from '@/core/queue/queue.service';
import { DispatchNotificationUseCase } from '../application/dispatch-notification.use-case';
import { type DispatchJob, type DispatchQueue } from '../application/ports';

@Injectable()
export class BullDispatchQueue implements DispatchQueue {
  constructor(private readonly queue: QueueService) {}

  enqueue(job: DispatchJob): Promise<void> {
    return this.queue.add(QueueName.NOTIFICATIONS, job.channel, job, {
      // BullMQ rejects custom ids containing ":" (its key separator).
      jobId: `${job.notificationId}-${job.channel}`,
    });
  }
}

@Injectable()
@QueueProcessor({ queue: QueueName.NOTIFICATIONS, concurrency: 10 })
export class NotificationProcessor implements JobHandler<DispatchJob> {
  constructor(private readonly dispatch: DispatchNotificationUseCase) {}

  handle(job: QueueJob<DispatchJob>): Promise<void> {
    return this.dispatch.execute(job.data);
  }
}
