import { CreateDishRequestSchema, IdSchema } from '@servo/contracts';
import { z } from 'zod';

const base = CreateDishRequestSchema.shape;

/** Price typed as text (`85.000`, `85000`) → integer VND validated by the contract rule. */
export const priceInput = z
  .string()
  .trim()
  .min(1, { error: 'required' })
  .transform((v) => Number(v.replace(/\D/g, '')))
  .pipe(base.price);

/** Add / edit dish form. `imageKey: undefined` means "image unchanged". */
export const dishFormSchema = z.object({
  nameVi: base.nameVi,
  nameEn: base.nameEn,
  price: priceInput,
  categoryId: IdSchema,
  inStock: z.boolean(),
  featured: z.boolean(),
  imageKey: z.string().max(300).nullable().optional(),
});

export type DishFormInput = z.input<typeof dishFormSchema>;
export type DishFormOutput = z.output<typeof dishFormSchema>;
