import 'server-only';

import { isApiError } from '@servo/api-client/errors';
import { type Order } from '@servo/contracts';
import { serverFetchOrNull } from '@/core/http/server';

/** Guest order by code + tracking token; `null` when not found / wrong or malformed token. */
export async function getTrackedOrder(code: string, token: string): Promise<Order | null> {
  try {
    return await serverFetchOrNull<Order>(
      `/public/orders/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`,
      { withCookies: false },
    );
  } catch (error) {
    // A malformed token is a 400: show the same "not found" screen. Outages go to error.tsx.
    if (isApiError(error) && error.status === 400) return null;
    throw error;
  }
}
