import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../errors';
import { configureApiClient, customFetch, readCookie, resetApiClient } from '../fetcher';

type FetchMock = ReturnType<typeof vi.fn<typeof fetch>>;

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });

const problem = (status: number, code: string) => ({
  type: 'about:blank',
  title: 'Problem',
  status,
  code,
  detail: `detail ${code}`,
});

const urlOf = (input: RequestInfo | URL | undefined): string =>
  input instanceof Request ? input.url : input instanceof URL ? input.href : (input ?? '');
const callUrl = (mock: FetchMock, i: number) => urlOf(mock.mock.calls[i]?.[0]);
const callHeaders = (mock: FetchMock, i: number) => new Headers(mock.mock.calls[i]?.[1]?.headers);

let fetchMock: FetchMock;

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  configureApiClient({
    baseUrl: 'http://api.test/api/v1/',
    fetch: fetchMock,
    getCsrfToken: () => 'csrf-123',
  });
});

afterEach(() => {
  resetApiClient();
  vi.unstubAllGlobals();
});

describe('customFetch', () => {
  it('sends cookies, resolves the URL and parses JSON', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
    await expect(customFetch<{ ok: boolean }>('/dishes')).resolves.toEqual({ ok: true });
    expect(callUrl(fetchMock, 0)).toBe('http://api.test/api/v1/dishes');
    expect(fetchMock.mock.calls[0]?.[1]?.credentials).toBe('include');
  });

  it('does not duplicate the version prefix of generated paths', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
    await customFetch('/api/v1/dishes?limit=5');
    expect(callUrl(fetchMock, 0)).toBe('http://api.test/api/v1/dishes?limit=5');
  });

  it('adds the CSRF header to unsafe methods only', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(json(200, {})));
    await customFetch('/dishes');
    await customFetch('/dishes', { method: 'POST', body: '{}' });
    expect(callHeaders(fetchMock, 0).get('x-csrf-token')).toBeNull();
    expect(callHeaders(fetchMock, 1).get('x-csrf-token')).toBe('csrf-123');
    expect(callHeaders(fetchMock, 1).get('content-type')).toBe('application/json');
  });

  it('refreshes once on 401 and retries the request', async () => {
    fetchMock
      .mockResolvedValueOnce(json(401, problem(401, 'UNAUTHENTICATED')))
      .mockResolvedValueOnce(json(200, { ok: true }))
      .mockResolvedValueOnce(json(200, { id: 1 }));
    await expect(customFetch('/auth/me')).resolves.toEqual({ id: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(callUrl(fetchMock, 1)).toBe('http://api.test/api/v1/auth/refresh');
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('POST');
  });

  it('shares one refresh between concurrent 401s', async () => {
    let refreshCalls = 0;
    let firstAttempts = 0;
    fetchMock.mockImplementation((input) => {
      const url = urlOf(input);
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        return Promise.resolve(json(200, {}));
      }
      firstAttempts += 1;
      return Promise.resolve(
        firstAttempts <= 2 ? json(401, problem(401, 'UNAUTHENTICATED')) : json(200, { url }),
      );
    });
    await Promise.all([customFetch('/a'), customFetch('/b')]);
    expect(refreshCalls).toBe(1);
  });

  it('calls onUnauthorized and throws when refresh fails', async () => {
    const onUnauthorized = vi.fn();
    configureApiClient({ onUnauthorized });
    fetchMock
      .mockResolvedValueOnce(json(401, problem(401, 'UNAUTHENTICATED')))
      .mockResolvedValueOnce(json(401, problem(401, 'TOKEN_EXPIRED')));
    await expect(customFetch('/auth/me')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHENTICATED',
    });
    expect(onUnauthorized).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not try to refresh for login failures', async () => {
    fetchMock.mockResolvedValueOnce(json(401, problem(401, 'INVALID_CREDENTIALS')));
    await expect(customFetch('/auth/login', { method: 'POST', body: '{}' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('throws ApiError carrying Problem Details', async () => {
    fetchMock.mockResolvedValueOnce(json(409, problem(409, 'TABLE_NAME_TAKEN')));
    const error = await customFetch('/tables', { method: 'POST', body: '{}' }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'TABLE_NAME_TAKEN',
      message: 'detail TABLE_NAME_TAKEN',
      problem: { code: 'TABLE_NAME_TAKEN' },
    });
  });

  it('derives a code from the status when the body is not Problem Details', async () => {
    fetchMock.mockResolvedValueOnce(new Response('oops', { status: 404 }));
    await expect(customFetch('/x')).rejects.toMatchObject({ code: 'NOT_FOUND', problem: null });
  });

  it('wraps network failures', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(customFetch('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
  });

  it('returns undefined for 204', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(customFetch('/x', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});

describe('readCookie', () => {
  it('reads the CSRF cookie by default', async () => {
    vi.stubGlobal('document', { cookie: 'a=1; sv_csrf=tok%3D1; b=2' });
    expect(readCookie('sv_csrf')).toBe('tok=1');
    resetApiClient();
    configureApiClient({ baseUrl: 'http://api.test', fetch: fetchMock });
    fetchMock.mockResolvedValueOnce(json(200, {}));
    await customFetch('/x', { method: 'PATCH', body: '{}' });
    expect(callHeaders(fetchMock, 0).get('x-csrf-token')).toBe('tok=1');
  });
});
