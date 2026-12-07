import { z } from 'zod';

export const IdSchema = z.uuid();
export const IsoDateTimeSchema = z.iso.datetime({ offset: true });
/** YYYY-MM-DD */
export const IsoDateSchema = z.iso.date();
/** Vietnamese phone, digits with optional spaces / +84. */
export const PhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .pipe(z.string().regex(/^(\+84|0)\d{9,10}$/, { message: 'invalid_phone' }));
export const MoneySchema = z.number().int().nonnegative();

export const CursorQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type CursorQuery = z.infer<typeof CursorQuerySchema>;

export const paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  });
export type Paginated<T> = { items: T[]; nextCursor: string | null };

export const OkSchema = z.object({ ok: z.literal(true) });
export type Ok = z.infer<typeof OkSchema>;

export const LocalizedNameSchema = z.object({ vi: z.string(), en: z.string() });
export type LocalizedName = z.infer<typeof LocalizedNameSchema>;
