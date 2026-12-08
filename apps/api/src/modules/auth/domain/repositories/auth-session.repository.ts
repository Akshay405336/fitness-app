import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type AdminAuthSessionEntity } from '../entities/admin-auth-session.entity';
import { type SessionRevocationReason } from '../enums/admin-auth.enums';

export const AUTH_SESSION_REPOSITORY = Symbol('AUTH_SESSION_REPOSITORY');

export interface AuthSessionRepository {
  findById(id: string, tx?: DomainTransactionContext): Promise<AdminAuthSessionEntity | null>;
  findActiveByAdminId(
    adminUserId: string,
    now: Date,
    tx?: DomainTransactionContext,
  ): Promise<AdminAuthSessionEntity[]>;
  create(session: AdminAuthSessionEntity, tx?: DomainTransactionContext): Promise<void>;
  save(session: AdminAuthSessionEntity, tx?: DomainTransactionContext): Promise<void>;
  revokeAllActiveForAdmin(
    adminUserId: string,
    reason: SessionRevocationReason,
    now: Date,
    tx?: DomainTransactionContext,
  ): Promise<number>;
  purgeExpiredBefore(cutoffDate: Date, tx?: DomainTransactionContext): Promise<number>;
}
