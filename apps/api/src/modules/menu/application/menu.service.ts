import { Inject, Injectable } from '@nestjs/common';
import {
  type Category,
  type CreateDishRequest,
  type Dish,
  type DishQuery,
  ErrorCode,
  type Paginated,
  type UpdateDishRequest,
} from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { AppError } from '@/core/errors/app-error';
import { decodeOptionalCursor, mapPage } from '@/core/pagination/cursor';
import { StorageService } from '@/core/storage/storage.service';
import { toCategory, toDish } from './dish.mapper';
import { MENU_REPOSITORY, type MenuRepository } from './menu.port';

/** Menu use cases: public browsing + manager CRUD with soft delete / restore (D16). */
@Injectable()
export class MenuService {
  constructor(
    @Inject(MENU_REPOSITORY) private readonly repo: MenuRepository,
    private readonly storage: StorageService,
  ) {}

  private readonly url = (key: string) => this.storage.publicUrl(key);

  async categories(): Promise<Category[]> {
    return (await this.repo.listCategories()).map(toCategory);
  }

  async dishes(query: DishQuery): Promise<Paginated<Dish>> {
    const page = await this.repo.listDishes({
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.q ? { q: query.q } : {}),
      ...(query.featured === undefined ? {} : { featured: query.featured }),
      ...(query.inStock === undefined ? {} : { inStock: query.inStock }),
      ...(query.cursor ? { cursor: decodeOptionalCursor(query.cursor) } : {}),
      limit: query.limit,
    });
    return mapPage(page, (d) => toDish(d, this.url));
  }

  async dish(id: string): Promise<Dish> {
    const found = await this.repo.findDish(id);
    if (!found) throw new AppError(ErrorCode.NOT_FOUND, 'Dish not found');
    return toDish(found, this.url);
  }

  async create(input: CreateDishRequest): Promise<Dish> {
    await this.assertCategory(input.categoryId);
    const created = await this.repo.createDish(uuidv7(), {
      categoryId: input.categoryId,
      nameVi: input.nameVi,
      nameEn: input.nameEn,
      price: input.price,
      inStock: input.inStock,
      featured: input.featured,
      imageKey: input.imageKey ?? null,
    });
    return toDish(created, this.url);
  }

  async update(id: string, input: UpdateDishRequest): Promise<Dish> {
    await this.dish(id);
    if (input.categoryId) await this.assertCategory(input.categoryId);
    const { imageKey, ...rest } = input;
    const updated = await this.repo.updateDish(id, {
      ...stripUndefined(rest),
      ...(imageKey === undefined ? {} : { imageKey }),
    });
    return toDish(updated, this.url);
  }

  async setStock(id: string, inStock: boolean): Promise<Dish> {
    await this.dish(id);
    return toDish(await this.repo.updateDish(id, { inStock }), this.url);
  }

  async remove(id: string): Promise<void> {
    await this.dish(id);
    await this.repo.setDeletedAt(id, new Date());
  }

  async restore(id: string): Promise<Dish> {
    const found = await this.repo.findDish(id, true);
    if (!found) throw new AppError(ErrorCode.NOT_FOUND, 'Dish not found');
    return toDish(await this.repo.setDeletedAt(id, null), this.url);
  }

  private async assertCategory(id: string): Promise<void> {
    if (!(await this.repo.categoryExists(id))) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, 'Unknown category');
    }
  }
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}
