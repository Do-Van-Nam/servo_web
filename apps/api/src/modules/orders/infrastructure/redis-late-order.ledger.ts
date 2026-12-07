import { Inject, Injectable, Logger } from '@nestjs/common';
import { type Redis } from 'ioredis';
import { REDIS } from '@/core/redis/redis.module';
import { type LateOrderLedger } from '../application/orders.port';

const TTL_SECONDS = 24 * 3_600;

/** `SET NX` makes the "late" notification fire once per order across all API instances. */
@Injectable()
export class RedisLateOrderLedger implements LateOrderLedger {
  private readonly logger = new Logger(RedisLateOrderLedger.name);

  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  async markOnce(orderId: string): Promise<boolean> {
    try {
      const result = await this.redis.set(
        `servo:order-late:${orderId}`,
        '1',
        'EX',
        TTL_SECONDS,
        'NX',
      );
      return result === 'OK';
    } catch (error) {
      this.logger.debug(`late ledger unavailable: ${(error as Error).message}`);
      return false;
    }
  }
}
