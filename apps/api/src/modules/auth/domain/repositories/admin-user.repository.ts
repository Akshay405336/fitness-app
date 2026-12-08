import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type AdminUserEntity } from '../entities/admin-user.entity';

export const ADMIN_USER_REPOSITORY = Symbol('ADMIN_USER_REPOSITORY');

export interface AdminUserRepository {
  acquireSeedAdvisoryLock(tx: DomainTransactionContext): Promise<void>;
  findById(id: string, tx?: DomainTransactionContext): Promise<AdminUserEntity | null>;
  findByEmail(email: string, tx?: DomainTransactionContext): Promise<AdminUserEntity | null>;
  findActiveEnvSeeded(tx?: DomainTransactionContext): Promise<AdminUserEntity | null>;
  countActiveEnvSeeded(tx?: DomainTransactionContext): Promise<number>;
  create(admin: AdminUserEntity, tx?: DomainTransactionContext): Promise<void>;
  save(admin: AdminUserEntity, tx?: DomainTransactionContext): Promise<void>;
}
