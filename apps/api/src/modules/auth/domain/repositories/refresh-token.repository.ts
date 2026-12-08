import { type DomainTransactionContext } from '@/common/domain/transaction-context';

import { type AdminRefreshTokenEntity } from '../entities/admin-refresh-token.entity';

export const REFRESH_TOKEN_REPOSITORY = Symbol('REFRESH_TOKEN_REPOSITORY');

export interface RefreshTokenRepository {
  findByTokenId(
    tokenId: string,
    tx?: DomainTransactionContext,
  ): Promise<AdminRefreshTokenEntity | null>;
  findByTokenIdForUpdate(
    tokenId: string,
    tx: DomainTransactionContext,
  ): Promise<AdminRefreshTokenEntity | null>;
  create(token: AdminRefreshTokenEntity, tx?: DomainTransactionContext): Promise<void>;
  save(token: AdminRefreshTokenEntity, tx?: DomainTransactionContext): Promise<void>;
  revokeAllForSession(sessionId: string, now: Date, tx?: DomainTransactionContext): Promise<number>;
  revokeAllForAdmin(adminUserId: string, now: Date, tx?: DomainTransactionContext): Promise<number>;
  purgeExpiredBefore(cutoffDate: Date, tx?: DomainTransactionContext): Promise<number>;
}
