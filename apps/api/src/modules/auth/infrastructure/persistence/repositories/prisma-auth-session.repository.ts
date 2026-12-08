import { Injectable } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type SessionRevocationReason as PrismaSessionRevocationReason } from '@/generated/prisma/client';
import { type AdminAuthSessionEntity } from '@/modules/auth/domain/entities/admin-auth-session.entity';
import { type SessionRevocationReason } from '@/modules/auth/domain/enums/admin-auth.enums';
import { type AuthSessionRepository } from '@/modules/auth/domain/repositories/auth-session.repository';

import { AuthSessionMapper } from '../mappers/auth-session.mapper';

@Injectable()
export class PrismaAuthSessionRepository implements AuthSessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(
    id: string,
    tx?: DomainTransactionContext,
  ): Promise<AdminAuthSessionEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const record = await db.adminAuthSession.findUnique({ where: { id } });
    return record ? AuthSessionMapper.toDomain(record) : null;
  }

  async findActiveByAdminId(
    adminUserId: string,
    now: Date,
    tx?: DomainTransactionContext,
  ): Promise<AdminAuthSessionEntity[]> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const records = await db.adminAuthSession.findMany({
      where: {
        adminUserId,
        revokedAt: null,
        expiresAt: { gt: now },
        absoluteExpiresAt: { gt: now },
      },
      orderBy: { lastUsedAt: 'desc' },
    });
    return records.map((record) => AuthSessionMapper.toDomain(record));
  }

  async create(session: AdminAuthSessionEntity, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    await db.adminAuthSession.create({
      data: AuthSessionMapper.toPersistence(session),
    });
  }

  async save(session: AdminAuthSessionEntity, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const data = AuthSessionMapper.toPersistence(session);
    await db.adminAuthSession.update({
      where: { id: session.id },
      data: {
        lastUsedAt: data.lastUsedAt,
        expiresAt: data.expiresAt,
        revokedAt: data.revokedAt,
        revocationReason: data.revocationReason,
        updatedAt: data.updatedAt,
      },
    });
  }

  async revokeAllActiveForAdmin(
    adminUserId: string,
    reason: SessionRevocationReason,
    now: Date,
    tx?: DomainTransactionContext,
  ): Promise<number> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const result = await db.adminAuthSession.updateMany({
      where: {
        adminUserId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
        revocationReason: reason as PrismaSessionRevocationReason,
        updatedAt: now,
      },
    });
    return result.count;
  }

  async purgeExpiredBefore(cutoffDate: Date, tx?: DomainTransactionContext): Promise<number> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const result = await db.adminAuthSession.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: cutoffDate } },
          { absoluteExpiresAt: { lt: cutoffDate } },
          { revokedAt: { lt: cutoffDate } },
        ],
      },
    });
    return result.count;
  }
}
