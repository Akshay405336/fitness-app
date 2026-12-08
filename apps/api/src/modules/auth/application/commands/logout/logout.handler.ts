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
  AUTH_TOKEN_PORT,
  type AuthTokenPort,
} from '@/modules/auth/application/ports/auth-token.port';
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

import { LogoutCommand } from './logout.command';
import { type LogoutResult } from './logout.result';

@CommandHandler(LogoutCommand)
export class LogoutHandler implements ICommandHandler<LogoutCommand, LogoutResult> {
  constructor(
    @Inject(AUTH_SESSION_REPOSITORY)
    private readonly sessions: AuthSessionRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
    @Inject(AUTH_TOKEN_PORT)
    private readonly authTokens: AuthTokenPort,
    @Inject(AUTH_AUDIT_LOG_PORT)
    private readonly auditLog: AuthAuditLogPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async execute(command: LogoutCommand): Promise<LogoutResult> {
    let targetSessionId = command.input.sessionId;
    let targetAdminUserId = command.input.adminUserId;

    if (!targetSessionId && command.input.refreshToken) {
      try {
        const claims = await this.authTokens.verifyRefreshToken(command.input.refreshToken);
        targetSessionId = claims.sid;
        targetAdminUserId = claims.sub;
      } catch {
        // Logout remains safe and idempotent even when presented with an expired/invalid cookie.
      }
    }

    if (!targetSessionId) {
      return { loggedOut: true };
    }

    const now = this.clock.now();

    await this.transaction.runInTransaction(async (tx) => {
      const session = await this.sessions.findById(targetSessionId, tx);
      if (!session || session.isRevoked()) {
        return;
      }

      if (targetAdminUserId && session.adminUserId !== targetAdminUserId) {
        return;
      }

      session.revoke(SessionRevocationReason.LOGOUT, now);
      await this.sessions.save(session, tx);
      await this.refreshTokens.revokeAllForSession(session.id, now, tx);

      await this.auditLog.record(
        {
          adminUserId: session.adminUserId,
          sessionId: session.id,
          eventType: AuthAuditEventType.LOGOUT,
          outcome: AuthAuditOutcome.SUCCESS,
          requestId: command.input.requestId,
          ipAddress: command.input.ipAddress,
        },
        tx,
      );
    });

    return { loggedOut: true };
  }
}
