import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@/core/database/prisma.service';
import { type NewSession, type SessionRepository } from '../domain/repositories';
import { type LoginSession, type StoredRefreshToken } from '../domain/session';

const sessionFields = {
  id: true,
  userId: true,
  userAgent: true,
  ip: true,
  expiresAt: true,
  revokedAt: true,
  lastUsedAt: true,
  createdAt: true,
} as const;

@Injectable()
export class PrismaSessionRepository implements SessionRepository {
  constructor(private readonly db: TransactionHost) {}

  create(session: NewSession): Promise<LoginSession> {
    return this.db.client.session.create({ data: session, select: sessionFields });
  }

  findById(id: string): Promise<LoginSession | null> {
    return this.db.client.session.findUnique({ where: { id }, select: sessionFields });
  }

  listActive(userId: string, now: Date): Promise<LoginSession[]> {
    return this.db.client.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: now } },
      orderBy: { lastUsedAt: 'desc' },
      select: sessionFields,
    });
  }

  async touch(id: string, at: Date): Promise<void> {
    await this.db.client.session.update({ where: { id }, data: { lastUsedAt: at } });
  }

  async revoke(id: string, at: Date): Promise<void> {
    await this.db.client.session.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: at },
    });
  }

  async revokeAllForUser(userId: string, at: Date, exceptSessionId?: string): Promise<void> {
    await this.db.client.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: { revokedAt: at },
    });
  }

  async addRefreshToken(token: {
    id: string;
    sessionId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.db.client.refreshToken.create({ data: token });
  }

  async findRefreshToken(tokenHash: string): Promise<StoredRefreshToken | null> {
    return this.db.client.refreshToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        sessionId: true,
        expiresAt: true,
        usedAt: true,
        session: { select: sessionFields },
      },
    });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const { count } = await this.db.client.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: at },
    });
    return count === 1;
  }
}
