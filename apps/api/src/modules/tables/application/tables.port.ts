import { type TableStatus, type Zone } from '@servo/contracts';
import { type TableRecord } from '../domain/table';

export interface TableWrite {
  name: string;
  seats: number;
  zone: Zone;
}

export interface TablesRepository {
  list(): Promise<TableRecord[]>;
  findById(id: string, includeDeleted?: boolean): Promise<TableRecord | null>;
  /** Names are unique across all rows, soft-deleted included. */
  findIdByName(name: string): Promise<string | null>;
  create(
    id: string,
    data: TableWrite & { qrToken: string; status: TableStatus },
  ): Promise<TableRecord>;
  update(id: string, data: Partial<TableWrite> & { qrToken?: string }): Promise<TableRecord>;
  setDeletedAt(id: string, deletedAt: Date | null): Promise<TableRecord>;
}
export const TABLES_REPOSITORY = Symbol('TablesRepository');

/** Renders the QR code image of a URL. */
export interface QrRenderer {
  svg(content: string): Promise<string>;
}
export const QR_RENDERER = Symbol('QrRenderer');
