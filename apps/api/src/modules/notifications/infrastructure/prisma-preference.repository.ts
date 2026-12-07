import { Injectable } from '@nestjs/common';
import { type NotificationChannel, type NotificationType } from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { TransactionHost } from '@/core/database/prisma.service';
import { type PreferenceOverride } from '../domain/preferences';
import { type PreferenceRepository } from '../domain/repositories';

@Injectable()
export class PrismaPreferenceRepository implements PreferenceRepository {
  constructor(private readonly db: TransactionHost) {}

  overrides(userId: string): Promise<PreferenceOverride[]> {
    return this.db.client.notificationPreference.findMany({
      where: { userId },
      select: { type: true, channel: true, enabled: true },
    });
  }

  async upsert(
    userId: string,
    prefs: { type: NotificationType; channel: NotificationChannel; enabled: boolean }[],
  ): Promise<void> {
    for (const pref of prefs) {
      await this.db.client.notificationPreference.upsert({
        where: { userId_type_channel: { userId, type: pref.type, channel: pref.channel } },
        create: { id: uuidv7(), userId, ...pref },
        update: { enabled: pref.enabled },
      });
    }
  }
}
