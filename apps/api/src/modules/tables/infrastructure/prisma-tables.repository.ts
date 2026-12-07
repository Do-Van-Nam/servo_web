import { Injectable } from '@nestjs/common';
import { type TableStatus } from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { type Prisma } from '@/generated/prisma/client';
import { openTableOrdersWhere } from '@/modules/orders/infrastructure/prisma-orders.repository';
import { type TableWrite, type TablesRepository } from '../application/tables.port';
import { type TableRecord } from '../domain/table';

type Row = Prisma.DiningTableGetPayload<object>;

@Injectable()
export class PrismaTablesRepository implements TablesRepository {
  constructor(private readonly db: TransactionHost) {}

  async list(): Promise<TableRecord[]> {
    const rows = await this.db.client.diningTable.findMany({
      where: { deletedAt: null },
      orderBy: [{ zone: 'asc' }, { name: 'asc' }],
    });
    return Promise.all(rows.map((r) => this.withOpenOrders(r)));
  }

  async findById(id: string, includeDeleted = false): Promise<TableRecord | null> {
    const row = await this.db.client.diningTable.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
    });
    return row ? this.withOpenOrders(row) : null;
  }

  async findIdByName(name: string): Promise<string | null> {
    const row = await this.db.client.diningTable.findUnique({
      where: { name },
      select: { id: true },
    });
    return row?.id ?? null;
  }

  async create(
    id: string,
    data: TableWrite & { qrToken: string; status: TableStatus },
  ): Promise<TableRecord> {
    return this.withOpenOrders(await this.db.client.diningTable.create({ data: { id, ...data } }));
  }

  async update(id: string, data: Partial<TableWrite> & { qrToken?: string }): Promise<TableRecord> {
    return this.withOpenOrders(await this.db.client.diningTable.update({ where: { id }, data }));
  }

  async setDeletedAt(id: string, deletedAt: Date | null): Promise<TableRecord> {
    return this.withOpenOrders(
      await this.db.client.diningTable.update({ where: { id }, data: { deletedAt } }),
    );
  }

  private async withOpenOrders(row: Row): Promise<TableRecord> {
    const openOrders = await this.db.client.order.count({ where: openTableOrdersWhere(row.id) });
    return {
      id: row.id,
      name: row.name,
      seats: row.seats,
      zone: row.zone,
      status: row.status,
      qrToken: row.qrToken,
      deletedAt: row.deletedAt,
      openOrders,
    };
  }
}
