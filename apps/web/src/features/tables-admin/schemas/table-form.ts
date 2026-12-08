import { CreateTableRequestSchema } from '@servo/contracts';
import { z } from 'zod';

const base = CreateTableRequestSchema.shape;

/** Add / edit table form: contract rules (seats 1–40), seats typed as text. */
export const tableFormSchema = z.object({
  name: base.name,
  seats: z
    .string()
    .trim()
    .min(1, { error: 'required' })
    .transform(Number)
    .pipe(z.number().int().min(1).max(40)),
  zone: base.zone,
});

export type TableFormInput = z.input<typeof tableFormSchema>;
export type TableFormOutput = z.output<typeof tableFormSchema>;
