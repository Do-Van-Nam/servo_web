import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@/core/database/prisma.service';
import { type QrTableLookup } from '../application/qr.port';

@Injectable()
export class PrismaQrTableLookup implements QrTableLookup {
  constructor(private readonly db: TransactionHost) {}

  async findTableId(qrToken: string): Promise<string | null> {
    const row = await this.db.client.diningTable.findFirst({
      where: { qrToken, deletedAt: null },
      select: { id: true },
    });
    return row?.id ?? null;
  }
}
