import { Inject, Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { type JobsOptions, Queue } from 'bullmq';
import { type Redis } from 'ioredis';
import { AppConfig } from '@/core/config/app-config';
import { REDIS } from '@/core/redis/redis.module';
import { type QueueName, QueueUnavailableError } from './queue.constants';

const ENQUEUE_TIMEOUT_MS = 3_000;

const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2_000 },
  removeOnComplete: { age: 3_600, count: 1_000 },
  removeOnFail: { age: 7 * 24 * 3_600 },
};

/** Producer side of BullMQ. Fails fast (instead of hanging) when Redis is unreachable. */
@Injectable()
export class QueueService implements OnApplicationShutdown {
  private readonly logger = new Logger(QueueService.name);
  private readonly queues = new Map<QueueName, Queue>();

  constructor(
    private readonly config: AppConfig,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async add(
    queue: QueueName,
    name: string,
    data: unknown,
    options: JobsOptions = {},
  ): Promise<void> {
    if (this.redis.status !== 'ready') {
      throw new QueueUnavailableError(queue, `redis is ${this.redis.status}`);
    }
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new QueueUnavailableError(queue, 'enqueue timed out'));
      }, ENQUEUE_TIMEOUT_MS);
    });
    try {
      await Promise.race([
        this.get(queue).add(name, data, { ...DEFAULT_JOB_OPTIONS, ...options }),
        timeout,
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  private get(name: QueueName): Queue {
    let queue = this.queues.get(name);
    if (!queue) {
      queue = new Queue(name, {
        connection: { url: this.config.env.REDIS_URL, enableOfflineQueue: false },
      });
      queue.on('error', (error: Error) => {
        this.logger.warn(`queue ${name}: ${error.message}`);
      });
      this.queues.set(name, queue);
    }
    return queue;
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.allSettled([...this.queues.values()].map((q) => q.close()));
  }
}
