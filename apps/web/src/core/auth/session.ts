import 'server-only';

import { type Role, type User } from '@servo/contracts';
import { redirect } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { cache } from 'react';
import { serverFetchOrNull } from '@/core/http/server';
import { getPathname } from '@/i18n/navigation';

/** Current user for this request (`GET /auth/me`), deduplicated per render with React `cache`. */
export const getSession = cache(async (): Promise<User | null> =>
  serverFetchOrNull<User>('/auth/me'),
);

/**
 * Ensures a signed-in user (optionally with one of `roles`). Redirects to
 * `/login?next=<path>` when signed out and to `/forbidden` when the role does not match.
 * The proxy already does a coarse check; this is the authoritative one for rendering.
 */
export async function requireUser(nextPath: string, roles?: readonly Role[]): Promise<User> {
  const user = await getSession();
  const locale = await getLocale();
  if (!user) {
    redirect(getPathname({ href: { pathname: '/login', query: { next: nextPath } }, locale }));
  }
  if (roles && !roles.includes(user.role)) {
    redirect(getPathname({ href: '/forbidden', locale }));
  }
  return user;
}
