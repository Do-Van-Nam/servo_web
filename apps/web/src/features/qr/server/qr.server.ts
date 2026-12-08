import 'server-only';

import { isApiError } from '@servo/api-client/errors';
import { type QrSession } from '@servo/contracts';
import { cache } from 'react';
import { serverFetchOrNull } from '@/core/http/server';

/** Table session behind a QR token; `null` when the token is unknown, rotated or malformed. */
export const getQrSession = cache(async (token: string): Promise<QrSession | null> => {
  try {
    return await serverFetchOrNull<QrSession>(`/qr/${encodeURIComponent(token)}`, {
      withCookies: false,
    });
  } catch (error) {
    if (isApiError(error) && error.status === 400) return null;
    throw error;
  }
});
