import { z } from 'zod';
import { CursorQuerySchema, IdSchema, IsoDateTimeSchema, MoneySchema } from './common';

export const CategorySchema = z.object({
  id: IdSchema,
  slug: z.string(),
  nameVi: z.string(),
  nameEn: z.string(),
  sortOrder: z.number().int(),
});
export type Category = z.infer<typeof CategorySchema>;

export const DishSchema = z.object({
  id: IdSchema,
  categoryId: IdSchema,
  nameVi: z.string(),
  nameEn: z.string(),
  price: MoneySchema,
  inStock: z.boolean(),
  featured: z.boolean(),
  imageUrl: z.string().nullable(),
  updatedAt: IsoDateTimeSchema,
});
export type Dish = z.infer<typeof DishSchema>;

const boolish = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional();

export const DishQuerySchema = CursorQuerySchema.extend({
  categoryId: IdSchema.optional(),
  q: z.string().trim().max(80).optional(),
  featured: boolish,
  inStock: boolish,
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type DishQuery = z.infer<typeof DishQuerySchema>;

export const CreateDishRequestSchema = z.object({
  categoryId: IdSchema,
  nameVi: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  price: z.number().int().min(1000).max(100_000_000),
  inStock: z.boolean().default(true),
  featured: z.boolean().default(false),
  /** Object key returned by `POST /uploads/presign`. */
  imageKey: z.string().max(300).nullable().optional(),
});
export type CreateDishRequest = z.infer<typeof CreateDishRequestSchema>;

export const UpdateDishRequestSchema = CreateDishRequestSchema.partial();
export type UpdateDishRequest = z.infer<typeof UpdateDishRequestSchema>;

export const UpdateStockRequestSchema = z.object({ inStock: z.boolean() });
export type UpdateStockRequest = z.infer<typeof UpdateStockRequestSchema>;
