import { Injectable } from '@nestjs/common';
import { Locale, type Role } from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { type Recipient } from '../domain/notification';
import { type RecipientDirectory } from '../domain/repositories';

const recipientSelect = {
  id: true,
  email: true,
  locale: true,
  notificationPrefs: { select: { type: true, channel: true, enabled: true } },
  _count: { select: { pushSubscriptions: true } },
} as const;

interface RecipientRow {
  id: string;
  email: string;
  locale: string;
  notificationPrefs: Recipient['overrides'];
  _count: { pushSubscriptions: number };
}

const toRecipient = (row: RecipientRow): Recipient => ({
  id: row.id,
  email: row.email,
  locale: row.locale === Locale.EN ? Locale.EN : Locale.VI,
  overrides: row.notificationPrefs,
  pushSubscriptions: row._count.pushSubscriptions,
});

@Injectable()
export class PrismaRecipientDirectory implements RecipientDirectory {
  constructor(private readonly db: TransactionHost) {}

  async resolve(userIds: readonly string[], roles: readonly Role[]): Promise<Recipient[]> {
    if (userIds.length === 0 && roles.length === 0) return [];
    const rows = await this.db.client.user.findMany({
      where: {
        deletedAt: null,
        OR: [
          ...(userIds.length ? [{ id: { in: [...userIds] } }] : []),
          ...(roles.length ? [{ role: { in: [...roles] } }] : []),
        ],
      },
      select: recipientSelect,
    });
    return rows.map(toRecipient);
  }

  async findOne(userId: string): Promise<Recipient | null> {
    const row = await this.db.client.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: recipientSelect,
    });
    return row ? toRecipient(row) : null;
  }
}
