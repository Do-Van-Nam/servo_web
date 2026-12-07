import { AUTH_COOKIES, CSRF_HEADER, type Role } from '@servo/contracts';
import { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { env } from '@/core/env';
import { routing } from '@/i18n/routing';
import { decodeAccessToken, PATHNAME_HEADER, requiredRoles, stripLocale } from '@/lib/route-access';

const intlMiddleware = createMiddleware(routing);

/** Server-side base URL of the API (same value as `core/env` API_INTERNAL_URL). */
const API_URL = env.API_INTERNAL_URL.replace(/\/$/, '');

function localizedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

function redirectToLogin(req: NextRequest, locale: string, path: string): NextResponse {
  const url = req.nextUrl.clone();
  url.pathname = localizedPath(locale, '/login');
  url.search = '';
  url.searchParams.set('next', `${path}${req.nextUrl.search}`);
  return NextResponse.redirect(url);
}

function redirectToForbidden(req: NextRequest, locale: string): NextResponse {
  const url = req.nextUrl.clone();
  url.pathname = localizedPath(locale, '/forbidden');
  url.search = '';
  return NextResponse.redirect(url);
}

/**
 * Tries `POST /auth/refresh` with the visitor's refresh + CSRF cookies. Returns the new
 * `Set-Cookie` headers and the refreshed role, or null. Only possible when the refresh cookie
 * is visible to the web origin (see D27); otherwise the login page refreshes silently.
 */
async function tryRefresh(req: NextRequest): Promise<{ setCookies: string[]; role: Role } | null> {
  const refresh = req.cookies.get(AUTH_COOKIES.refresh)?.value;
  const csrf = req.cookies.get(AUTH_COOKIES.csrf)?.value;
  if (!refresh || !csrf) return null;
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        cookie: `${AUTH_COOKIES.refresh}=${encodeURIComponent(refresh)}; ${AUTH_COOKIES.csrf}=${encodeURIComponent(csrf)}`,
        [CSRF_HEADER]: csrf,
      },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const setCookies = res.headers.getSetCookie();
    const access = setCookies
      .map((c) => c.split(';')[0] ?? '')
      .find((c) => c.startsWith(`${AUTH_COOKIES.access}=`))
      ?.slice(AUTH_COOKIES.access.length + 1);
    const claims = access ? decodeAccessToken(decodeURIComponent(access)) : null;
    return claims ? { setCookies, role: claims.role } : null;
  } catch {
    return null;
  }
}

/**
 * Next 16 proxy (D7, D26): locale routing (next-intl) + coarse route protection.
 * The JWT is only decoded — never trusted for data; the API re-checks every request.
 */
export default async function proxy(incoming: NextRequest): Promise<NextResponse> {
  const { locale, path } = stripLocale(incoming.nextUrl.pathname);
  // Layouts cannot read the pathname; expose it (locale-less) for `requireUser(nextPath)`.
  const forwarded = new Headers(incoming.headers);
  forwarded.set(PATHNAME_HEADER, path);
  const req = new NextRequest(incoming, { headers: forwarded });
  const roles = requiredRoles(path);
  if (roles === null) return intlMiddleware(req);

  const claims = decodeAccessToken(req.cookies.get(AUTH_COOKIES.access)?.value);
  let role = claims?.role ?? null;
  let setCookies: string[] = [];

  if (!role) {
    const refreshed = await tryRefresh(req);
    if (!refreshed) return redirectToLogin(req, locale, path);
    role = refreshed.role;
    setCookies = refreshed.setCookies;
  }

  const response =
    roles.length > 0 && !roles.includes(role)
      ? redirectToForbidden(req, locale)
      : intlMiddleware(req);
  for (const cookie of setCookies) response.headers.append('set-cookie', cookie);
  return response;
}

export const config = {
  // Everything except API routes, Next internals, Vercel internals and files with an extension.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
