import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  type CreateTableRequest,
  ErrorCode,
  type Table,
  TableStatus,
  type UpdateTableRequest,
} from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { AppConfig } from '@/core/config/app-config';
import { AppError } from '@/core/errors/app-error';
import { qrPath, type TableRecord } from '../domain/table';
import {
  QR_RENDERER,
  type QrRenderer,
  TABLES_REPOSITORY,
  type TablesRepository,
} from './tables.port';

export const newQrToken = (): string => randomBytes(18).toString('base64url');

const toTable = (t: TableRecord): Table => ({
  id: t.id,
  name: t.name,
  seats: t.seats,
  zone: t.zone,
  status: t.status,
  qrToken: t.qrToken,
  openOrders: t.openOrders,
});

/** Floor plan management: CRUD with soft delete + restore (D16), QR rendering and rotation. */
@Injectable()
export class TablesService {
  constructor(
    @Inject(TABLES_REPOSITORY) private readonly repo: TablesRepository,
    @Inject(QR_RENDERER) private readonly qr: QrRenderer,
    private readonly config: AppConfig,
  ) {}

  async list(): Promise<Table[]> {
    return (await this.repo.list()).map(toTable);
  }

  async create(input: CreateTableRequest): Promise<Table> {
    await this.assertNameFree(input.name);
    const created = await this.repo.create(uuidv7(), {
      name: input.name,
      seats: input.seats,
      zone: input.zone,
      qrToken: newQrToken(),
      status: TableStatus.FREE,
    });
    return toTable(created);
  }

  async update(id: string, input: UpdateTableRequest): Promise<Table> {
    await this.get(id);
    if (input.name) await this.assertNameFree(input.name, id);
    return toTable(
      await this.repo.update(id, {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.seats === undefined ? {} : { seats: input.seats }),
        ...(input.zone === undefined ? {} : { zone: input.zone }),
      }),
    );
  }

  async remove(id: string): Promise<void> {
    const table = await this.get(id);
    if (table.openOrders > 0) {
      throw new AppError(ErrorCode.TABLE_HAS_OPEN_ORDERS, 'Table still has open orders');
    }
    await this.repo.setDeletedAt(id, new Date());
  }

  async restore(id: string): Promise<Table> {
    const found = await this.repo.findById(id, true);
    if (!found) throw new AppError(ErrorCode.NOT_FOUND, 'Table not found');
    return toTable(await this.repo.setDeletedAt(id, null));
  }

  /** Invalidates printed QR codes (e.g. after one was photographed and abused). */
  async rotateQr(id: string): Promise<Table> {
    await this.get(id);
    return toTable(await this.repo.update(id, { qrToken: newQrToken() }));
  }

  async qrSvg(id: string): Promise<{ name: string; svg: string }> {
    const table = await this.get(id);
    const url = `${this.config.env.WEB_PUBLIC_URL.replace(/\/$/, '')}${qrPath(table.qrToken)}`;
    return { name: table.name, svg: await this.qr.svg(url) };
  }

  private async get(id: string): Promise<TableRecord> {
    const table = await this.repo.findById(id);
    if (!table) throw new AppError(ErrorCode.NOT_FOUND, 'Table not found');
    return table;
  }

  private async assertNameFree(name: string, exceptId?: string): Promise<void> {
    const owner = await this.repo.findIdByName(name);
    if (owner && owner !== exceptId) {
      throw new AppError(ErrorCode.TABLE_NAME_TAKEN, `Table ${name} already exists`);
    }
  }
}
