import { customFetch, readCookie, refreshSession, resolveApiUrl } from '@servo/api-client';
import { toApiError } from '@servo/api-client/errors';
import {
  AUTH_COOKIES,
  type AuthResponse,
  type CsrfResponse,
  type EmailRequest,
  type LoginRequest,
  type Ok,
  type RegisterRequest,
  type ResetPasswordRequest,
  type TokenRequest,
  type User,
} from '@servo/contracts';

/**
 * Thin wrappers over the auth endpoints. They use the shared `customFetch` (cookies, CSRF,
 * Problem Details → ApiError). Swap for the orval-generated hooks once `pnpm gen:api` runs.
 */
const post = <T>(path: string, body?: unknown) =>
  customFetch<T>(path, {
    method: 'POST',
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

/** Makes sure the double-submit CSRF cookie exists before cookie-authenticated mutations. */
export async function ensureCsrf(): Promise<void> {
  if (readCookie(AUTH_COOKIES.csrf)) return;
  await customFetch<CsrfResponse>('/auth/csrf');
}

export const authApi = {
  login: (body: LoginRequest) => post<AuthResponse>('/auth/login', body),
  register: (body: RegisterRequest) => post<AuthResponse>('/auth/register', body),
  logout: async () => {
    await ensureCsrf();
    return post<Ok>('/auth/logout');
  },
  forgotPassword: (body: EmailRequest) => post<Ok>('/auth/forgot-password', body),
  resetPassword: (body: ResetPasswordRequest) => post<Ok>('/auth/reset-password', body),
  verifyEmail: (body: TokenRequest) => post<Ok>('/auth/verify-email', body),
  resendVerification: (body: EmailRequest) => post<Ok>('/auth/resend-verification', body),
};

/**
 * Current user or `null` — never redirects (unlike `customFetch`, whose 401 handler sends the
 * visitor to /login). Tries one silent refresh first, so expired access tokens recover.
 */
export async function fetchCurrentUser(): Promise<User | null> {
  const get = () =>
    fetch(resolveApiUrl('/auth/me'), {
      credentials: 'include',
      headers: { accept: 'application/json' },
    });
  let res = await get();
  if (res.status === 401 && (await refreshSession())) res = await get();
  if (res.status === 401) return null;
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as User;
}

export const authKeys = {
  me: ['auth', 'me'] as const,
};
