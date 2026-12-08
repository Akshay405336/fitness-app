import { Injectable } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { mapPrismaError } from '@/common/infrastructure/database/prisma-error.mapper';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { AdminProvisioningSource, AdminStatus } from '@/generated/prisma/client';
import { type AdminUserEntity } from '@/modules/auth/domain/entities/admin-user.entity';
import { type AdminUserRepository } from '@/modules/auth/domain/repositories/admin-user.repository';

import { AdminUserMapper } from '../mappers/admin-user.mapper';

const SUPER_ADMIN_SEED_ADVISORY_LOCK_KEY = 948271605;

@Injectable()
export class PrismaAdminUserRepository implements AdminUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async acquireSeedAdvisoryLock(tx: DomainTransactionContext): Promise<void> {
    const db = unwrapPrismaTransaction(tx, this.prisma);
    await db.$executeRaw`SELECT pg_advisory_xact_lock(${SUPER_ADMIN_SEED_ADVISORY_LOCK_KEY})`;
  }

  async findById(id: string, tx?: DomainTransactionContext): Promise<AdminUserEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const record = await db.adminUser.findUnique({ where: { id } });
    return record ? AdminUserMapper.toDomain(record) : null;
  }

  async findByEmail(email: string, tx?: DomainTransactionContext): Promise<AdminUserEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const record = await db.adminUser.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    return record ? AdminUserMapper.toDomain(record) : null;
  }

  async findActiveEnvSeeded(tx?: DomainTransactionContext): Promise<AdminUserEntity | null> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const record = await db.adminUser.findFirst({
      where: {
        provisioningSource: AdminProvisioningSource.ENV_SEED,
        status: AdminStatus.ACTIVE,
      },
    });
    return record ? AdminUserMapper.toDomain(record) : null;
  }

  async countActiveEnvSeeded(tx?: DomainTransactionContext): Promise<number> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    return db.adminUser.count({
      where: {
        provisioningSource: AdminProvisioningSource.ENV_SEED,
        status: AdminStatus.ACTIVE,
      },
    });
  }

  async create(admin: AdminUserEntity, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    try {
      await db.adminUser.create({
        data: AdminUserMapper.toPersistence(admin),
      });
    } catch (error) {
      throw mapPrismaError(error, 'Administrator');
    }
  }

  async save(admin: AdminUserEntity, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;
    const data = AdminUserMapper.toPersistence(admin);
    try {
      await db.adminUser.update({
        where: { id: admin.id },
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          passwordHash: data.passwordHash,
          role: data.role,
          status: data.status,
          credentialVersion: data.credentialVersion,
          lastLoginAt: data.lastLoginAt,
          passwordChangedAt: data.passwordChangedAt,
          deactivatedAt: data.deactivatedAt,
          updatedAt: data.updatedAt,
        },
      });
    } catch (error) {
      throw mapPrismaError(error, 'Administrator');
    }
  }
}
