import { type AdminRefreshToken as PrismaAdminRefreshToken } from '@/generated/prisma/client';
import { AdminRefreshTokenEntity } from '@/modules/auth/domain/entities/admin-refresh-token.entity';
import { TokenFingerprintVo } from '@/modules/auth/domain/value-objects/token-fingerprint.vo';

export class RefreshTokenMapper {
  static toDomain(record: PrismaAdminRefreshToken): AdminRefreshTokenEntity {
    return AdminRefreshTokenEntity.reconstitute(record.id, {
      sessionId: record.sessionId,
      tokenId: record.tokenId,
      tokenHash: TokenFingerprintVo.fromHash(record.tokenHash),
      issuedAt: record.issuedAt,
      expiresAt: record.expiresAt,
      usedAt: record.usedAt,
      revokedAt: record.revokedAt,
      replacedByTokenId: record.replacedByTokenId,
    });
  }

  static toPersistence(entity: AdminRefreshTokenEntity) {
    return {
      id: entity.id,
      sessionId: entity.sessionId,
      tokenId: entity.tokenId,
      tokenHash: entity.tokenHash.value,
      issuedAt: entity.issuedAt,
      expiresAt: entity.expiresAt,
      usedAt: entity.usedAt,
      revokedAt: entity.revokedAt,
      replacedByTokenId: entity.replacedByTokenId,
    };
  }
}
