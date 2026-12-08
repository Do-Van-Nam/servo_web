import { AUTH_COOKIES, CSRF_HEADER } from '@servo/contracts';
import { ApiError, toApiError } from './errors';

export interface ApiClientConfig {
  /** Absolute API base, e.g. `http://localhost:4000/api/v1`. */
  baseUrl: string;
  /** Returns the double-submit CSRF token; defaults to reading the `sv_csrf` cookie. */
  getCsrfToken: () => string | null;
  /** Called when a request is still 401 after a refresh attempt (session is gone). */
  onUnauthorized: () => void;
  /** Injectable for tests / custom transports. */
  fetch: typeof fetch;
  refreshPath: string;
}

/** Version prefix present in every generated path and usually in `baseUrl`. */
const API_PREFIX = '/api/v1';
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
/** Endpoints where a 401 means "wrong credentials", not "expired access token". */
const NO_REFRESH_PATHS = ['/auth/login', '/auth/refresh', '/auth/register', '/auth/pin-login'];

export function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  for (const part of document.cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

const defaults: ApiClientConfig = {
  baseUrl: '',
  getCsrfToken: () => readCookie(AUTH_COOKIES.csrf),
  onUnauthorized: () => undefined,
  fetch: (input, init) => fetch(input, init),
  refreshPath: '/auth/refresh',
};

let config: ApiClientConfig = { ...defaults };

export function configureApiClient(options: Partial<ApiClientConfig>): void {
  config = { ...config, ...options };
}

/** Restores defaults (tests). */
export function resetApiClient(): void {
  config = { ...defaults };
  refreshing = null;
}

/** Absolute URL for an API path (also used for EventSource streams). */
export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  const base = config.baseUrl.replace(/\/$/, '');
  let rel = path.startsWith('/') ? path : `/${path}`;
  // Generated hooks use full OpenAPI paths (`/api/v1/...`) while the base already ends with
  // the version prefix: strip the duplicate so both styles resolve to the same URL.
  if (base.endsWith(API_PREFIX) && (rel === API_PREFIX || rel.startsWith(`${API_PREFIX}/`))) {
    rel = rel.slice(API_PREFIX.length) || '/';
  }
  return `${base}${rel}`;
}

async function send(url: string, init: RequestInit): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (UNSAFE_METHODS.has(method)) {
    const token = config.getCsrfToken();
    if (token) headers.set(CSRF_HEADER, token);
  }
  if (typeof init.body === 'string' && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }
  if (!headers.has('accept')) headers.set('accept', 'application/json');
  try {
    return await config.fetch(resolveApiUrl(url), {
      ...init,
      method,
      headers,
      credentials: 'include',
    });
  } catch (cause) {
    throw ApiError.network(cause);
  }
}

let refreshing: Promise<boolean> | null = null;

/** Single-flight refresh: concurrent 401s share one `POST /auth/refresh`. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= send(config.refreshPath, { method: 'POST' })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function parseBody<T>(res: Response): Promise<T> {
  if (res.status === 204 || res.headers.get('content-length') === '0') {
    return undefined as T;
  }
  const type = res.headers.get('content-type') ?? '';
  if (type.includes('json')) return (await res.json()) as T;
  return (await res.text()) as T;
}

const canRefresh = (url: string): boolean =>
  !NO_REFRESH_PATHS.some((p) => url.split('?')[0]?.endsWith(p));

/**
 * Mutator used by every orval-generated hook. Sends cookies, adds the CSRF header to unsafe
 * methods, refreshes the session once on 401 and throws `ApiError` (Problem Details) on failure.
 */
export async function customFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  let res = await send(url, init);
  if (res.status === 401 && canRefresh(url)) {
    if (await refreshSession()) res = await send(url, init);
    if (res.status === 401) config.onUnauthorized();
  }
  if (!res.ok) throw await toApiError(res);
  return parseBody<T>(res);
}

export default customFetch;
