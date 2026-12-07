import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@/core/database/prisma.service';
import { type Prisma } from '@/generated/prisma/client';
import { type SettingsRepository } from '../application/settings.port';
import { type SettingKey } from '../domain/settings';

@Injectable()
export class PrismaSettingsRepository implements SettingsRepository {
  constructor(private readonly db: TransactionHost) {}

  async find(key: SettingKey): Promise<unknown> {
    const row = await this.db.client.setting.findUnique({ where: { key } });
    return row?.value ?? null;
  }

  async save(key: SettingKey, value: Record<string, unknown>): Promise<void> {
    const json = value as Prisma.InputJsonObject;
    await this.db.client.setting.upsert({
      where: { key },
      create: { key, value: json },
      update: { value: json },
    });
  }
}
