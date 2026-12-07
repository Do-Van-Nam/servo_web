import { DiscoveryService } from '@nestjs/core';

export const QueueName = { NOTIFICATIONS: 'notifications', MAIL: 'mail' } as const;
export type QueueName = (typeof QueueName)[keyof typeof QueueName];

/** Minimal job view handed to processors (structurally satisfied by a BullMQ `Job`). */
export interface QueueJob<T> {
  readonly id?: string;
  readonly name: string;
  readonly data: T;
  readonly attemptsMade: number;
  updateData(data: T): Promise<void>;
}

export interface JobHandler<T = unknown> {
  handle(job: QueueJob<T>): Promise<void>;
}

/** Marks a provider as the processor of a queue. It runs only when workers are enabled. */
export const QueueProcessor = DiscoveryService.createDecorator<{
  queue: QueueName;
  concurrency?: number;
}>();

export class QueueUnavailableError extends Error {
  constructor(queue: QueueName, reason: string) {
    super(`Queue "${queue}" unavailable: ${reason}`);
    this.name = 'QueueUnavailableError';
  }
}
