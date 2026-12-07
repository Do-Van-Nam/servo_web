import { type Role } from '@servo/contracts';
import { type Request } from 'express';

/** Identity extracted from a verified access token. */
export interface AuthUser {
  id: string;
  role: Role;
  /** Login session (refresh-token family) the token belongs to. */
  sessionId: string;
}

/** How the request was authenticated: cookies are CSRF-protected, bearer tokens are not. */
export type AuthTransport = 'cookie' | 'bearer';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  authTransport?: AuthTransport;
}
