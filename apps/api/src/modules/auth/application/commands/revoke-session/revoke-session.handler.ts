import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ForbiddenOperationException } from '@/common/application/exceptions/forbidden-operation.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  AUTH_AUDIT_LOG_PORT,
  type AuthAuditLogPort,
} from '@/modules/auth/application/ports/auth-audit-log.port';
import {
  AuthAuditEventType,
  AuthAuditOutcome,
  SessionRevocationReason,
} from '@/modules/auth/domain/enums/admin-auth.enums';
import {
  AUTH_SESSION_REPOSITORY,
  type AuthSessionRepository,
} from '@/modules/auth/domain/repositories/auth-session.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '@/modules/auth/domain/repositories/refresh-token.repository';

import { RevokeSessionCommand } from './revoke-session.command';
import { type RevokeSessionResult } from './revoke-session.result';

@CommandHandler(RevokeSessionCommand)
export class RevokeSessionHandler implements ICommandHandler<
  RevokeSessionCommand,
  RevokeSessionResult
> {
  constructor(
    @Inject(AUTH_SESSION_REPOSITORY)
    private readonly sessions: AuthSessionRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
    @Inject(AUTH_AUDIT_LOG_PORT)
    private readonly auditLog: AuthAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(command: RevokeSessionCommand): Promise<RevokeSessionResult> {
    const now = this.clock.now();

    await this.transaction.runInTransaction(async (tx) => {
      const session = await this.sessions.findById(command.input.targetSessionId, tx);
      if (!session) {
        throw new ResourceNotFoundException('Authentication session was not found.');
      }

      if (session.adminUserId !== command.input.adminUserId) {
        throw new ForbiddenOperationException(
          'You do not have permission to revoke another administrator session.',
        );
      }

      if (!session.isRevoked()) {
        session.revoke(SessionRevocationReason.MANUAL_REVOCATION, now);
        await this.sessions.save(session, tx);
        await this.refreshTokens.revokeAllForSession(session.id, now, tx);

        await this.auditLog.record(
          {
            adminUserId: command.input.adminUserId,
            sessionId: session.id,
            eventType: AuthAuditEventType.SESSION_REVOKED,
            outcome: AuthAuditOutcome.SUCCESS,
            requestId: command.input.requestId,
            ipAddress: command.input.ipAddress,
            metadata: {
              revokedBySessionId: command.input.currentSessionId,
            },
          },
          tx,
        );
      }
    });

    return {
      revokedSessionId: command.input.targetSessionId,
    };
  }
}
