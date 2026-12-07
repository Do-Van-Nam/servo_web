import { type Session, type User } from '@servo/contracts';
import { type LoginSession } from '../domain/session';
import { type UserAccount } from '../domain/user';

export const toUserDto = (user: UserAccount): User => ({
  id: user.id,
  email: user.email,
  name: user.name,
  phone: user.phone,
  role: user.role,
  shift: user.shift,
  locale: user.locale,
  emailVerified: user.emailVerifiedAt !== null,
  createdAt: user.createdAt.toISOString(),
});

export const toSessionDto = (session: LoginSession, currentSessionId: string): Session => ({
  id: session.id,
  userAgent: session.userAgent,
  ip: session.ip,
  createdAt: session.createdAt.toISOString(),
  lastUsedAt: session.lastUsedAt.toISOString(),
  current: session.id === currentSessionId,
});
