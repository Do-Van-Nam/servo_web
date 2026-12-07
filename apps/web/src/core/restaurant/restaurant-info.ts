import 'server-only';

import { type RestaurantInfo } from '@servo/contracts';
import { cache } from 'react';
import { serverFetch } from '@/core/http/server';
import { reportError } from '@/core/errors/report-error';

/**
 * Public restaurant settings (`GET /restaurant`: hours, address, VAT, delivery fee…),
 * cached for 5 minutes in the Next data cache. Resolves `null` when the API is unreachable
 * so layouts still render (the footer simply hides the hours).
 */
export const getRestaurantInfo = cache(async (): Promise<RestaurantInfo | null> => {
  try {
    return await serverFetch<RestaurantInfo>('/restaurant', {
      withCookies: false,
      next: { revalidate: 300, tags: ['restaurant'] },
    });
  } catch (error) {
    reportError(error, { scope: 'getRestaurantInfo' });
    return null;
  }
});
