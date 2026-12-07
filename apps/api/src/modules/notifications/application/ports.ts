import { type NotificationChannel } from '@servo/contracts';

export interface DispatchJob {
  notificationId: string;
  channel: NotificationChannel;
}

/** Port over the `notifications` queue; throws `QueueUnavailableError` when Redis is down. */
export interface DispatchQueue {
  enqueue(job: DispatchJob): Promise<void>;
}

export interface PushSettings {
  enabled: boolean;
  publicKey: string | null;
}

export const DISPATCH_QUEUE = Symbol('DispatchQueue');
export const PUSH_SETTINGS = Symbol('PushSettings');
