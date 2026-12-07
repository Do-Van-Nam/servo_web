import { Injectable } from '@nestjs/common';
import { type NotificationType } from '@servo/contracts';
import { z } from 'zod';
import { TransactionHost } from '@/core/database/prisma.service';
import { type Notification as NotificationRow } from '@/generated/prisma/client';
import { type NotificationParams, type StoredNotification } from '../domain/notification';
import { type NotificationPage, type NotificationRepository } from '../domain/repositories';

const ParamsSchema = z.record(z.string(), z.union([z.string(), z.number()])).catch({});

export const toStoredNotification = (row: NotificationRow): StoredNotification => ({
  id: row.id,
  userId: row.userId,
  type: row.type,
  params: ParamsSchema.parse(row.params),
  link: row.link,
  readAt: row.readAt,
  createdAt: row.createdAt,
});

@Injectable()
export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly db: TransactionHost) {}

  async createMany(
    rows: {
      id: string;
      userId: string;
      type: NotificationType;
      params: NotificationParams;
      link: string | null;
    }[],
  ): Promise<void> {
    await this.db.client.notification.createMany({ data: rows });
  }

  async findById(id: string): Promise<StoredNotification | null> {
    const row = await this.db.client.notification.findUnique({ where: { id } });
    return row ? toStoredNotification(row) : null;
  }

  async list(
    userId: string,
    options: { unread?: boolean; afterId?: string; limit: number },
  ): Promise<NotificationPage> {
    const rows = await this.db.client.notification.findMany({
      where: {
        userId,
        ...(options.unread === true ? { readAt: null } : {}),
        ...(options.unread === false ? { readAt: { not: null } } : {}),
        ...(options.afterId ? { id: { lt: options.afterId } } : {}),
      },
      orderBy: { id: 'desc' },
      take: options.limit + 1,
    });
    const hasMore = rows.length > options.limit;
    const items = rows.slice(0, options.limit).map(toStoredNotification);
    return { items, nextCursorId: hasMore ? (items.at(-1)?.id ?? null) : null };
  }

  unreadCount(userId: string): Promise<number> {
    return this.db.client.notification.count({ where: { userId, readAt: null } });
  }

  async markRead(userId: string, id: string, at: Date): Promise<boolean> {
    const row = await this.db.client.notification.findFirst({
      where: { id, userId },
      select: { readAt: true },
    });
    if (!row) return false;
    if (!row.readAt)
      await this.db.client.notification.update({ where: { id }, data: { readAt: at } });
    return true;
  }

  async markAllRead(userId: string, at: Date): Promise<void> {
    await this.db.client.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: at },
    });
  }
}
