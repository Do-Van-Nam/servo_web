import { type LoggerService } from '@nestjs/common';
import { Redis, type RedisOptions } from 'ioredis';

/** Reconnect forever with a capped backoff: the API must keep running while Redis is down. */
const retryStrategy = (times: number): number => Math.min(times * 500, 5_000);

/**
 * Creates an ioredis client that fails fast while disconnected (no offline queue),
 * so HTTP requests never hang on Redis, and logs connection state changes once.
 */
export function createRedisClient(
  url: string,
  name: string,
  logger: LoggerService,
  options: RedisOptions = {},
): Redis {
  const client = new Redis(url, {
    connectionName: `servo-${name}`,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    retryStrategy,
    ...options,
  });
  let healthy = true;
  client.on('ready', () => {
    if (!healthy) logger.log(`Redis (${name}) connected`, 'Redis');
    healthy = true;
  });
  client.on('error', (error: Error) => {
    if (healthy) logger.warn(`Redis (${name}) unavailable: ${error.message}`, 'Redis');
    healthy = false;
  });
  return client;
}

/** Closes a client without throwing (used on shutdown). */
export async function closeRedis(client: Redis): Promise<void> {
  if (client.status === 'end') return;
  try {
    await client.quit();
  } catch {
    client.disconnect();
  }
}
