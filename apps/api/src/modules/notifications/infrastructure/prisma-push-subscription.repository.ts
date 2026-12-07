import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@/core/database/prisma.service';
import {
  type PushSubscriptionRepository,
  type StoredPushSubscription,
} from '../domain/repositories';

@Injectable()
export class PrismaPushSubscriptionRepository implements PushSubscriptionRepository {
  constructor(private readonly db: TransactionHost) {}

  async upsert(sub: {
    id: string;
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    userAgent: string | null;
  }): Promise<void> {
    await this.db.client.pushSubscription.upsert({
      where: { endpoint: sub.endpoint },
      create: sub,
      update: { userId: sub.userId, p256dh: sub.p256dh, auth: sub.auth, userAgent: sub.userAgent },
    });
  }

  async remove(userId: string, endpoint: string): Promise<void> {
    await this.db.client.pushSubscription.deleteMany({ where: { userId, endpoint } });
  }

  async removeById(id: string): Promise<void> {
    await this.db.client.pushSubscription.deleteMany({ where: { id } });
  }

  listByUser(userId: string): Promise<StoredPushSubscription[]> {
    return this.db.client.pushSubscription.findMany({
      where: { userId },
      select: { id: true, endpoint: true, p256dh: true, auth: true },
    });
  }

  async touch(id: string, at: Date): Promise<void> {
    await this.db.client.pushSubscription.updateMany({ where: { id }, data: { lastUsedAt: at } });
  }
}
