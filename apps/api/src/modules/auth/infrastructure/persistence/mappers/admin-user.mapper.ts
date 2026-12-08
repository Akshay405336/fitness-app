import {
  type AdminProvisioningSource as PrismaAdminProvisioningSource,
  type AdminRole as PrismaAdminRole,
  type AdminStatus as PrismaAdminStatus,
  type AdminUser as PrismaAdminUser,
} from '@/generated/prisma/client';
import { AdminUserEntity } from '@/modules/auth/domain/entities/admin-user.entity';
import {
  type AdminProvisioningSource,
  type AdminRole,
  type AdminStatus,
} from '@/modules/auth/domain/enums/admin-auth.enums';
import { EmailVo } from '@/modules/auth/domain/value-objects/email.vo';
import { PasswordHashVo } from '@/modules/auth/domain/value-objects/password-hash.vo';

export class AdminUserMapper {
  static toDomain(record: PrismaAdminUser): AdminUserEntity {
    return AdminUserEntity.reconstitute(record.id, {
      firstName: record.firstName,
      lastName: record.lastName,
      email: EmailVo.create(record.email),
      passwordHash: PasswordHashVo.create(record.passwordHash),
      role: record.role as AdminRole,
      status: record.status as AdminStatus,
      provisioningSource: record.provisioningSource as AdminProvisioningSource,
      credentialVersion: record.credentialVersion,
      lastLoginAt: record.lastLoginAt,
      passwordChangedAt: record.passwordChangedAt,
      deactivatedAt: record.deactivatedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }

  static toPersistence(entity: AdminUserEntity) {
    return {
      id: entity.id,
      firstName: entity.firstName,
      lastName: entity.lastName,
      email: entity.email.value,
      passwordHash: entity.passwordHash.value,
      role: entity.role as PrismaAdminRole,
      status: entity.status as PrismaAdminStatus,
      provisioningSource: entity.provisioningSource as PrismaAdminProvisioningSource,
      credentialVersion: entity.credentialVersion,
      lastLoginAt: entity.lastLoginAt,
      passwordChangedAt: entity.passwordChangedAt,
      deactivatedAt: entity.deactivatedAt,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
