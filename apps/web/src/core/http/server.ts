import 'server-only';

import { ApiError, toApiError } from '@servo/api-client/errors';
import { REQUEST_ID_HEADER } from '@servo/contracts';
import { cookies, headers } from 'next/headers';
import { env } from '@/core/env';

export interface ServerFetchOptions extends Omit<RequestInit, 'body'> {
  /** JSON body (serialized automatically). */
  json?: unknown;
  /** Next.js data cache control, e.g. `{ revalidate: 60, tags: ['menu'] }`. */
  next?: NextFetchRequestConfig;
  /** Forward the visitor's cookies (default true). Disable for public, cacheable data. */
  withCookies?: boolean;
}

/** Absolute URL of an API path for server-side calls. */
export function apiUrl(path: string): string {
  return `${env.API_INTERNAL_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

async function buildHeaders(options: ServerFetchOptions): Promise<Headers> {
  const result = new Headers(options.headers);
  result.set('accept', 'application/json');
  if (options.json !== undefined) result.set('content-type', 'application/json');
  const incoming = await headers();
  const requestId = incoming.get(REQUEST_ID_HEADER);
  if (requestId) result.set(REQUEST_ID_HEADER, requestId);
  if (options.withCookies !== false) {
    const jar = await cookies();
    const cookieHeader = jar
      .getAll()
      .map((c) => `${c.name}=${encodeURIComponent(c.value)}`)
      .join('; ');
    if (cookieHeader) result.set('cookie', cookieHeader);
  }
  return result;
}

async function request(path: string, options: ServerFetchOptions): Promise<Response> {
  const { json, withCookies: _withCookies, next, ...init } = options;
  try {
    return await fetch(apiUrl(path), {
      ...init,
      headers: await buildHeaders(options),
      ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
      ...(next ? { next } : { cache: 'no-store' }),
    });
  } catch (cause) {
    throw ApiError.network(cause);
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Server-side API call (Server Components, route handlers, server actions). Forwards the
 * visitor's cookies and request id. Throws `ApiError` (Problem Details) on any non-2xx.
 */
export async function serverFetch<T>(path: string, options: ServerFetchOptions = {}): Promise<T> {
  const res = await request(path, options);
  if (!res.ok) throw await toApiError(res);
  return parse<T>(res);
}

/**
 * Same as `serverFetch` but resolves `null` for 401 (no / expired session) and 404,
 * so pages can render the "signed out" or "not found" state without try/catch.
 */
export async function serverFetchOrNull<T>(
  path: string,
  options: ServerFetchOptions = {},
): Promise<T | null> {
  const res = await request(path, options);
  if (res.status === 401 || res.status === 404) return null;
  if (!res.ok) throw await toApiError(res);
  return parse<T>(res);
}
