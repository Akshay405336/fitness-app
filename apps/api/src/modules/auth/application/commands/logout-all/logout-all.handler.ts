import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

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

import { LogoutAllCommand } from './logout-all.command';
import { type LogoutAllResult } from './logout-all.result';

@CommandHandler(LogoutAllCommand)
export class LogoutAllHandler implements ICommandHandler<LogoutAllCommand, LogoutAllResult> {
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

  async execute(command: LogoutAllCommand): Promise<LogoutAllResult> {
    const now = this.clock.now();

    const revokedSessions = await this.transaction.runInTransaction(async (tx) => {
      const count = await this.sessions.revokeAllActiveForAdmin(
        command.input.adminUserId,
        SessionRevocationReason.LOGOUT_ALL,
        now,
        tx,
      );
      await this.refreshTokens.revokeAllForAdmin(command.input.adminUserId, now, tx);

      await this.auditLog.record(
        {
          adminUserId: command.input.adminUserId,
          sessionId: command.input.sessionId,
          eventType: AuthAuditEventType.LOGOUT_ALL,
          outcome: AuthAuditOutcome.SUCCESS,
          requestId: command.input.requestId,
          ipAddress: command.input.ipAddress,
          metadata: { revokedSessions: count },
        },
        tx,
      );

      return count;
    });

    return { revokedSessions };
  }
}
