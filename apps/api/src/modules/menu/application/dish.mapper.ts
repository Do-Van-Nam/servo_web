import { type Category, type Dish } from '@servo/contracts';
import { type CategoryRecord, type DishRecord } from '../domain/dish';

export const toCategory = (c: CategoryRecord): Category => ({
  id: c.id,
  slug: c.slug,
  nameVi: c.nameVi,
  nameEn: c.nameEn,
  sortOrder: c.sortOrder,
});

export const toDish = (d: DishRecord, imageUrl: (key: string) => string): Dish => ({
  id: d.id,
  categoryId: d.categoryId,
  nameVi: d.nameVi,
  nameEn: d.nameEn,
  price: d.price,
  inStock: d.inStock,
  featured: d.featured,
  imageUrl: d.imageKey ? imageUrl(d.imageKey) : null,
  updatedAt: d.updatedAt.toISOString(),
});
