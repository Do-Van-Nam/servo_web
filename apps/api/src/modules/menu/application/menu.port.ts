import { type Paginated } from '@servo/contracts';
import { type CursorPayload } from '@/core/pagination/cursor';
import { type CategoryRecord, type DishRecord } from '../domain/dish';

export interface DishFilter {
  categoryId?: string;
  q?: string;
  featured?: boolean;
  inStock?: boolean;
  cursor?: CursorPayload;
  limit: number;
}

export interface DishWrite {
  categoryId: string;
  nameVi: string;
  nameEn: string;
  price: number;
  inStock: boolean;
  featured: boolean;
  imageKey: string | null;
}

export interface MenuRepository {
  listCategories(): Promise<CategoryRecord[]>;
  categoryExists(id: string): Promise<boolean>;
  listDishes(filter: DishFilter): Promise<Paginated<DishRecord>>;
  /** `includeDeleted` is needed for restore. */
  findDish(id: string, includeDeleted?: boolean): Promise<DishRecord | null>;
  createDish(id: string, data: DishWrite): Promise<DishRecord>;
  updateDish(id: string, data: Partial<DishWrite>): Promise<DishRecord>;
  setDeletedAt(id: string, deletedAt: Date | null): Promise<DishRecord>;
}
export const MENU_REPOSITORY = Symbol('MenuRepository');
