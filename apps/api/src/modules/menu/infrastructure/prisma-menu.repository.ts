import { Injectable } from '@nestjs/common';
import { type Paginated } from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { paginate } from '@/core/pagination/cursor';
import { type Prisma } from '@/generated/prisma/client';
import { type DishFilter, type DishWrite, type MenuRepository } from '../application/menu.port';
import { type CategoryRecord, type DishRecord } from '../domain/dish';

/** Dishes are listed by `sortOrder`, then id (time ordered) — keyset pagination on both. */
@Injectable()
export class PrismaMenuRepository implements MenuRepository {
  constructor(private readonly db: TransactionHost) {}

  listCategories(): Promise<CategoryRecord[]> {
    return this.db.client.category.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: { id: true, slug: true, nameVi: true, nameEn: true, sortOrder: true },
    });
  }

  async categoryExists(id: string): Promise<boolean> {
    return (await this.db.client.category.count({ where: { id, deletedAt: null } })) > 0;
  }

  async listDishes(filter: DishFilter): Promise<Paginated<DishRecord>> {
    const where: Prisma.DishWhereInput = {
      deletedAt: null,
      ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
      ...(filter.featured === undefined ? {} : { featured: filter.featured }),
      ...(filter.inStock === undefined ? {} : { inStock: filter.inStock }),
      ...(filter.q
        ? {
            OR: [
              { nameVi: { contains: filter.q, mode: 'insensitive' } },
              { nameEn: { contains: filter.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const cursor = filter.cursor;
    const sortKey = typeof cursor?.sortKey === 'number' ? cursor.sortKey : undefined;
    const keyset: Prisma.DishWhereInput | undefined =
      cursor && sortKey !== undefined
        ? {
            OR: [{ sortOrder: { gt: sortKey } }, { sortOrder: sortKey, id: { gt: cursor.id } }],
          }
        : undefined;
    const rows = await this.db.client.dish.findMany({
      where: keyset ? { AND: [where, keyset] } : where,
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      take: filter.limit + 1,
    });
    return paginate(rows, filter.limit, (d) => ({ id: d.id, sortKey: d.sortOrder }));
  }

  findDish(id: string, includeDeleted = false): Promise<DishRecord | null> {
    return this.db.client.dish.findFirst({
      where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
    });
  }

  createDish(id: string, data: DishWrite): Promise<DishRecord> {
    return this.db.client.dish.create({ data: { id, ...data } });
  }

  updateDish(id: string, data: Partial<DishWrite>): Promise<DishRecord> {
    return this.db.client.dish.update({ where: { id }, data });
  }

  setDeletedAt(id: string, deletedAt: Date | null): Promise<DishRecord> {
    return this.db.client.dish.update({ where: { id }, data: { deletedAt } });
  }
}
