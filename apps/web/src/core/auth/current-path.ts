import 'server-only';

import { headers } from 'next/headers';
import { PATHNAME_HEADER } from '@/lib/route-access';

/** Locale-less pathname of the current request (set by `src/proxy.ts`). */
export async function currentPath(fallback = '/'): Promise<string> {
  return (await headers()).get(PATHNAME_HEADER) ?? fallback;
}
