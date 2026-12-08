import { Injectable } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type AdminRefreshToken as PrismaAdminRefreshToken } from '@/generated/prisma/client';
import { type AdminRefreshTokenEntity } from '@/modules/auth/domain/entities/admin-refresh-token.entity';
import { type RefreshTokenRepository } from '@/modules/auth/domain/repositories/refresh-token.repository';

import { RefreshTokenMapper } from '../mappers/refresh-token.mapper';

@Injectable()
export class PrismaRefreshTokenRepository implements RefreshTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByTokenId(
    tokenId: string,
    tx?: DomainTransactionContext,
  ): Promise<AdminRefreshTokenEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const record = await db.adminRefreshToken.findUnique({ where: { tokenId } });
    return record ? RefreshTokenMapper.toDomain(record) : null;
  }

  async findByTokenIdForUpdate(
    tokenId: string,
    tx: DomainTransactionContext,
  ): Promise<AdminRefreshTokenEntity | null> {
    const db = unwrapPrismaTransaction(tx, this.prisma);
    const rows = await db.$queryRaw<PrismaAdminRefreshToken[]>`
      SELECT
        "id",
        "session_id" AS "sessionId",
        "token_id" AS "tokenId",
        "token_hash" AS "tokenHash",
        "issued_at" AS "issuedAt",
        "expires_at" AS "expiresAt",
        "used_at" AS "usedAt",
        "revoked_at" AS "revokedAt",
        "replaced_by_token_id" AS "replacedByTokenId"
      FROM "admin_refresh_tokens"
      WHERE "token_id" = ${tokenId}::uuid
      FOR UPDATE
    `;
    const record = rows[0];
    return record ? RefreshTokenMapper.toDomain(record) : null;
  }

  async create(token: AdminRefreshTokenEntity, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    await db.adminRefreshToken.create({
      data: RefreshTokenMapper.toPersistence(token),
    });
  }

  async save(token: AdminRefreshTokenEntity, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const data = RefreshTokenMapper.toPersistence(token);
    await db.adminRefreshToken.update({
      where: { id: token.id },
      data: {
        usedAt: data.usedAt,
        revokedAt: data.revokedAt,
        replacedByTokenId: data.replacedByTokenId,
      },
    });
  }

  async revokeAllForSession(
    sessionId: string,
    now: Date,
    tx?: DomainTransactionContext,
  ): Promise<number> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const result = await db.adminRefreshToken.updateMany({
      where: {
        sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });
    return result.count;
  }

  async revokeAllForAdmin(
    adminUserId: string,
    now: Date,
    tx?: DomainTransactionContext,
  ): Promise<number> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const result = await db.adminRefreshToken.updateMany({
      where: {
        session: { adminUserId },
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    });
    return result.count;
  }

  async purgeExpiredBefore(cutoffDate: Date, tx?: DomainTransactionContext): Promise<number> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const result = await db.adminRefreshToken.deleteMany({
      where: {
        expiresAt: { lt: cutoffDate },
      },
    });
    return result.count;
  }
}
