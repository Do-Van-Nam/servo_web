/** Dish as stored (framework-free). Prices are integer VND. */
export interface DishRecord {
  id: string;
  categoryId: string;
  nameVi: string;
  nameEn: string;
  price: number;
  inStock: boolean;
  featured: boolean;
  imageKey: string | null;
  sortOrder: number;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CategoryRecord {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  sortOrder: number;
}

/** A dish can be ordered only while it exists and is in stock. */
export const isOrderable = (dish: Pick<DishRecord, 'inStock' | 'deletedAt'>): boolean =>
  dish.inStock && dish.deletedAt === null;
