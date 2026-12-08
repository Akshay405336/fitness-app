import {
  type AdminAuthSession as PrismaAdminAuthSession,
  type SessionRevocationReason as PrismaSessionRevocationReason,
} from '@/generated/prisma/client';
import { AdminAuthSessionEntity } from '@/modules/auth/domain/entities/admin-auth-session.entity';
import { type SessionRevocationReason } from '@/modules/auth/domain/enums/admin-auth.enums';

export class AuthSessionMapper {
  static toDomain(record: PrismaAdminAuthSession): AdminAuthSessionEntity {
    return AdminAuthSessionEntity.reconstitute(record.id, {
      adminUserId: record.adminUserId,
      tokenFamilyId: record.tokenFamilyId,
      credentialVersion: record.credentialVersion,
      userAgent: record.userAgent,
      ipAddress: record.ipAddress,
      deviceName: record.deviceName,
      createdAt: record.createdAt,
      lastUsedAt: record.lastUsedAt,
      expiresAt: record.expiresAt,
      absoluteExpiresAt: record.absoluteExpiresAt,
      revokedAt: record.revokedAt,
      revocationReason: record.revocationReason as SessionRevocationReason | null,
      updatedAt: record.updatedAt,
    });
  }

  static toPersistence(entity: AdminAuthSessionEntity) {
    return {
      id: entity.id,
      adminUserId: entity.adminUserId,
      tokenFamilyId: entity.tokenFamilyId,
      credentialVersion: entity.credentialVersion,
      userAgent: entity.userAgent,
      ipAddress: entity.ipAddress,
      deviceName: entity.deviceName,
      createdAt: entity.createdAt,
      lastUsedAt: entity.lastUsedAt,
      expiresAt: entity.expiresAt,
      absoluteExpiresAt: entity.absoluteExpiresAt,
      revokedAt: entity.revokedAt,
      revocationReason: entity.revocationReason as PrismaSessionRevocationReason | null,
      updatedAt: entity.updatedAt,
    };
  }
}
