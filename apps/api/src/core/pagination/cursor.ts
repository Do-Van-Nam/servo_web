import { ErrorCode, type Paginated } from '@servo/contracts';
import { z } from 'zod';
import { AppError } from '@/core/errors/app-error';

/** Opaque cursor payload: the id of the last item (+ optional sort key). */
export interface CursorPayload {
  id: string;
  sortKey?: string | number;
}

const CursorPayloadSchema = z.object({
  id: z.string().min(1).max(64),
  sortKey: z.union([z.string().max(200), z.number()]).optional(),
});

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

/** Decodes a client cursor; malformed input is a 400 (VALIDATION_FAILED), never a 500. */
export function decodeCursor(cursor: string): CursorPayload {
  try {
    const json: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    const parsed = CursorPayloadSchema.parse(json);
    return parsed.sortKey === undefined ? { id: parsed.id } : parsed;
  } catch {
    throw new AppError(ErrorCode.VALIDATION_FAILED, 'Invalid cursor');
  }
}

export const decodeOptionalCursor = (cursor: string | undefined): CursorPayload | undefined =>
  cursor === undefined ? undefined : decodeCursor(cursor);

/**
 * Builds a page from rows fetched with `take: limit + 1`.
 * The extra row (if any) only signals that another page exists.
 */
export function paginate<T>(
  rows: readonly T[],
  limit: number,
  cursorOf: (item: T) => CursorPayload,
): Paginated<T> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : [...rows];
  const last = items.at(-1);
  return {
    items,
    nextCursor: hasMore && last !== undefined ? encodeCursor(cursorOf(last)) : null,
  };
}

/** Maps page items while keeping the cursor. */
export const mapPage = <T, U>(page: Paginated<T>, fn: (item: T) => U): Paginated<U> => ({
  items: page.items.map(fn),
  nextCursor: page.nextCursor,
});
