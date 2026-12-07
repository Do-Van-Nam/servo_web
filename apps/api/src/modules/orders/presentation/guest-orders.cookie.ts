import { AUTH_COOKIES, type GuestOrderRef, GuestOrderRefSchema } from '@servo/contracts';
import { type Request, type Response } from 'express';
import { z } from 'zod';
import { type AppConfig } from '@/core/config/app-config';
import { baseCookieOptions } from '@/core/security/cookies';

const MAX_REFS = 20;
const MAX_AGE_MS = 30 * 24 * 3_600 * 1_000;
const RefsSchema = z.array(GuestOrderRefSchema).max(MAX_REFS * 2);

/** Guest "my orders" (assumption 8): `{code, token}` list in an httpOnly cookie, base64url JSON. */
export function readGuestOrders(req: Request): GuestOrderRef[] {
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  const raw = cookies?.[AUTH_COOKIES.guestOrders];
  if (!raw) return [];
  try {
    const parsed = RefsSchema.safeParse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')));
    return parsed.success ? parsed.data.slice(0, MAX_REFS) : [];
  } catch {
    return [];
  }
}

export function rememberGuestOrder(
  req: Request,
  res: Response,
  config: AppConfig,
  ref: GuestOrderRef,
): void {
  const refs = [ref, ...readGuestOrders(req).filter((r) => r.code !== ref.code)].slice(0, MAX_REFS);
  res.cookie(AUTH_COOKIES.guestOrders, Buffer.from(JSON.stringify(refs)).toString('base64url'), {
    ...baseCookieOptions(config),
    httpOnly: true,
    path: '/',
    maxAge: MAX_AGE_MS,
  });
}

export const preferredLocale = (req: Request): 'vi' | 'en' =>
  (req.headers['accept-language'] ?? '').toLowerCase().startsWith('en') ? 'en' : 'vi';
