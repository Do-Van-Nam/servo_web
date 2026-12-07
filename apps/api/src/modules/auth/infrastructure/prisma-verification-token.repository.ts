import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@/core/database/prisma.service';
import { type VerificationTokenRepository } from '../domain/repositories';
import { type StoredVerificationToken, type VerificationPurpose } from '../domain/verification';

@Injectable()
export class PrismaVerificationTokenRepository implements VerificationTokenRepository {
  constructor(private readonly db: TransactionHost) {}

  async create(token: {
    id: string;
    userId: string;
    purpose: VerificationPurpose;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.db.client.verificationToken.create({ data: token });
  }

  findByHash(tokenHash: string): Promise<StoredVerificationToken | null> {
    return this.db.client.verificationToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, purpose: true, expiresAt: true, usedAt: true },
    });
  }

  async markUsed(id: string, at: Date): Promise<boolean> {
    const { count } = await this.db.client.verificationToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: at },
    });
    return count === 1;
  }

  async invalidateAll(userId: string, purpose: VerificationPurpose, at: Date): Promise<void> {
    await this.db.client.verificationToken.updateMany({
      where: { userId, purpose, usedAt: null },
      data: { usedAt: at },
    });
  }
}
