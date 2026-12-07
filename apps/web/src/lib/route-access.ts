import { KITCHEN_ROLES, MANAGEMENT_ROLES, type Role, RoleSchema } from '@servo/contracts';

/** Request header set by the proxy with the locale-less pathname (for layouts). */
export const PATHNAME_HEADER = 'x-servo-pathname';

const LOCALES = ['vi', 'en'] as const;
const DEFAULT_LOCALE = 'vi';

/** Splits `/en/admin` into `{ locale: 'en', path: '/admin' }` (`vi` has no prefix). */
export function stripLocale(pathname: string): { locale: string; path: string } {
  const [, first, ...rest] = pathname.split('/');
  if (first && (LOCALES as readonly string[]).includes(first)) {
    return { locale: first, path: `/${rest.join('/')}`.replace(/\/$/, '') || '/' };
  }
  return { locale: DEFAULT_LOCALE, path: pathname.replace(/\/$/, '') || '/' };
}

const matches = (path: string, prefix: string): boolean =>
  path === prefix || path.startsWith(`${prefix}/`);

/**
 * Roles allowed on a path: `null` = public, `[]` = any signed-in user, otherwise the list.
 * Keep in sync with the route groups in `src/app/[locale]`.
 */
export function requiredRoles(path: string): readonly Role[] | null {
  if (matches(path, '/admin/kitchen')) return KITCHEN_ROLES;
  if (matches(path, '/admin')) return MANAGEMENT_ROLES;
  if (matches(path, '/account') || matches(path, '/notifications')) return [];
  return null;
}

export interface AccessClaims {
  role: Role;
  /** Expiry, epoch seconds. */
  exp: number;
}

function base64UrlDecode(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * Reads role + expiry from an access JWT **without verifying the signature** — only for
 * routing decisions (D26). Returns null for malformed or expired tokens.
 */
export function decodeAccessToken(
  token: string | undefined,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): AccessClaims | null {
  if (!token) return null;
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const raw = JSON.parse(base64UrlDecode(payload)) as { role?: unknown; exp?: unknown };
    const role = RoleSchema.safeParse(raw.role);
    if (!role.success || typeof raw.exp !== 'number' || raw.exp <= nowSeconds) return null;
    return { role: role.data, exp: raw.exp };
  } catch {
    return null;
  }
}
