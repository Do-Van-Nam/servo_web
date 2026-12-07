import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { type Job, Worker } from 'bullmq';
import { AppConfig } from '@/core/config/app-config';
import { type JobHandler, QueueProcessor } from './queue.constants';

const isJobHandler = (value: unknown): value is JobHandler =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { handle?: unknown }).handle === 'function';

/**
 * Starts a BullMQ `Worker` for every `@QueueProcessor()` provider when `RUN_WORKERS` is on
 * (always on in `dist/worker.js`). Lets the API and the workers scale separately.
 */
@Injectable()
export class WorkerHost implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(WorkerHost.name);
  private readonly workers: Worker[] = [];

  constructor(
    private readonly config: AppConfig,
    private readonly discovery: DiscoveryService,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.config.env.RUN_WORKERS) return;
    for (const wrapper of this.discovery.getProviders({ metadataKey: QueueProcessor.KEY })) {
      const meta = this.discovery.getMetadataByDecorator(QueueProcessor, wrapper);
      const handler: unknown = wrapper.instance;
      if (!meta || !isJobHandler(handler)) continue;
      this.start(meta.queue, handler, meta.concurrency ?? 5);
    }
  }

  private start(queue: string, handler: JobHandler, concurrency: number): void {
    const worker = new Worker(queue, (job: Job) => handler.handle(job), {
      connection: { url: this.config.env.REDIS_URL, maxRetriesPerRequest: null },
      concurrency,
    });
    let healthy = true;
    worker.on('error', (error: Error) => {
      if (healthy) this.logger.warn(`worker ${queue}: ${error.message}`);
      healthy = false;
    });
    worker.on('ready', () => {
      healthy = true;
    });
    worker.on('failed', (job: Job | undefined, error: Error) => {
      this.logger.warn(
        `job ${queue}/${job?.name ?? '?'}#${job?.id ?? '?'} failed (attempt ${job?.attemptsMade ?? 0}): ${error.message}`,
      );
    });
    this.workers.push(worker);
    this.logger.log(`worker started for queue "${queue}" (concurrency ${concurrency})`);
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.allSettled(this.workers.map((w) => w.close()));
  }
}
