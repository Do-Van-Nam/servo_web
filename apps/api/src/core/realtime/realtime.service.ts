import { Injectable, Logger, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { RealtimeEvent } from '@servo/contracts';
import { type Redis } from 'ioredis';
import { filter, interval, map, merge, type Observable, Subject } from 'rxjs';
import { z } from 'zod';
import { AppConfig } from '@/core/config/app-config';
import { closeRedis, createRedisClient } from '@/core/redis/redis.factory';

export const REALTIME_CHANNEL = 'servo:events';
export const HEARTBEAT_MS = 25_000;

/** Topics: `staff`, `user:<id>`, `order:<id>`, `table:<id>`. */
export type Topic = 'staff' | `user:${string}` | `order:${string}` | `table:${string}`;

export const Topics = {
  staff: 'staff',
  user: (id: string): Topic => `user:${id}`,
  order: (id: string): Topic => `order:${id}`,
  table: (id: string): Topic => `table:${id}`,
} as const;

export interface RealtimeMessage {
  topic: string;
  event: string;
  data: unknown;
}

/** Shape expected by Nest `@Sse()` handlers. */
export interface SseMessage {
  type: string;
  data: string | object;
}

const MessageSchema = z.object({ topic: z.string(), event: z.string(), data: z.unknown() });

/**
 * Cross-instance fan-out for SSE: `publish()` goes through Redis pub/sub so every API
 * instance receives it; each instance pushes into a local Subject that SSE streams filter.
 * If Redis is down, the event is delivered locally (single-instance degradation).
 */
@Injectable()
export class RealtimeService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(RealtimeService.name);
  private readonly events = new Subject<RealtimeMessage>();
  private publisher!: Redis;
  private subscriber!: Redis;

  constructor(private readonly config: AppConfig) {}

  onModuleInit(): void {
    const url = this.config.env.REDIS_URL;
    this.publisher = createRedisClient(url, 'pub', this.logger);
    this.subscriber = createRedisClient(url, 'sub', this.logger, { enableOfflineQueue: true });
    this.subscriber.on('ready', () => {
      this.subscriber.subscribe(REALTIME_CHANNEL).catch((error: unknown) => {
        this.logger.warn(`subscribe failed: ${(error as Error).message}`);
      });
    });
    this.subscriber.on('message', (_channel: string, raw: string) => {
      this.dispatch(raw);
    });
  }

  async publish(topic: Topic, event: string, data: unknown): Promise<void> {
    const message: RealtimeMessage = { topic, event, data };
    if (this.publisher.status === 'ready' && this.subscriber.status === 'ready') {
      try {
        await this.publisher.publish(REALTIME_CHANNEL, JSON.stringify(message));
        return;
      } catch (error) {
        this.logger.warn(`publish failed, delivering locally: ${(error as Error).message}`);
      }
    }
    this.events.next(message);
  }

  /** SSE stream of the given topics, with a `ping` heartbeat every 25 s. */
  stream(topics: readonly Topic[]): Observable<SseMessage> {
    const wanted = new Set<string>(topics);
    const messages = this.events.pipe(
      filter((m) => wanted.has(m.topic)),
      map((m): SseMessage => ({ type: m.event, data: m.data ?? {} })),
    );
    const heartbeat = interval(HEARTBEAT_MS).pipe(
      map((): SseMessage => ({ type: RealtimeEvent.PING, data: { t: Date.now() } })),
    );
    return merge(messages, heartbeat);
  }

  private dispatch(raw: string): void {
    try {
      const parsed = MessageSchema.parse(JSON.parse(raw));
      this.events.next({ topic: parsed.topic, event: parsed.event, data: parsed.data });
    } catch {
      this.logger.warn('dropped malformed realtime message');
    }
  }

  async onApplicationShutdown(): Promise<void> {
    this.events.complete();
    await Promise.allSettled([closeRedis(this.publisher), closeRedis(this.subscriber)]);
  }
}
