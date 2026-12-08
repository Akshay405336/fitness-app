import { AUTH_ERROR_CODES, type AuthErrorCode } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { UnauthorizedApplicationException } from '@/common/application/exceptions/unauthorized.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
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
import { toAdminProfile } from '@/modules/auth/application/services/auth-profile.mapper';
import { AdminRefreshTokenEntity } from '@/modules/auth/domain/entities/admin-refresh-token.entity';
import {
  AuthAuditEventType,
  AuthAuditOutcome,
  SessionRevocationReason,
} from '@/modules/auth/domain/enums/admin-auth.enums';
import {
  ADMIN_USER_REPOSITORY,
  type AdminUserRepository,
} from '@/modules/auth/domain/repositories/admin-user.repository';
import {
  AUTH_SESSION_REPOSITORY,
  type AuthSessionRepository,
} from '@/modules/auth/domain/repositories/auth-session.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '@/modules/auth/domain/repositories/refresh-token.repository';
import { TokenFingerprintVo } from '@/modules/auth/domain/value-objects/token-fingerprint.vo';

import { RefreshTokenCommand } from './refresh-token.command';
import { type RefreshTokenResult } from './refresh-token.result';

type RefreshTransactionOutcome =
  { ok: true; result: RefreshTokenResult } | { ok: false; code: AuthErrorCode; message: string };

@CommandHandler(RefreshTokenCommand)
export class RefreshTokenHandler implements ICommandHandler<
  RefreshTokenCommand,
  RefreshTokenResult
> {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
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
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: RefreshTokenCommand): Promise<RefreshTokenResult> {
    if (!command.input.refreshToken || command.input.refreshToken.trim().length === 0) {
      throw new UnauthorizedApplicationException(
        'Refresh token is required.',
        AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,
      );
    }

    const claims = await this.authTokens.verifyRefreshToken(command.input.refreshToken);
    const presentedFingerprint = TokenFingerprintVo.fromRawToken(command.input.refreshToken);
    const now = this.clock.now();

    // Return failure outcomes cleanly from the transaction so session revocations and
    // replay-detection audit logs commit even when rejecting the HTTP request.
    const outcome = await this.transaction.runInTransaction<RefreshTransactionOutcome>(
      async (tx) => {
        const storedToken = await this.refreshTokens.findByTokenIdForUpdate(claims.jti, tx);
        if (!storedToken) {
          return {
            ok: false,
            code: AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,
            message: 'Refresh token is invalid.',
          };
        }

        const session = await this.sessions.findById(storedToken.sessionId, tx);
        if (!session || session.id !== claims.sid || session.tokenFamilyId !== claims.familyId) {
          return {
            ok: false,
            code: AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,
            message: 'Refresh session is invalid.',
          };
        }

        const admin = await this.adminUsers.findById(session.adminUserId, tx);
        if (!admin || admin.id !== claims.sub || !admin.isActive()) {
          session.revoke(SessionRevocationReason.ADMIN_DEACTIVATED, now);
          await this.sessions.save(session, tx);
          await this.refreshTokens.revokeAllForSession(session.id, now, tx);
          return {
            ok: false,
            code: AUTH_ERROR_CODES.SESSION_REVOKED,
            message: 'Administrator account is inactive.',
          };
        }

        if (
          admin.credentialVersion !== session.credentialVersion ||
          admin.credentialVersion !== claims.ver
        ) {
          session.revoke(SessionRevocationReason.CREDENTIALS_ROTATED, now);
          await this.sessions.save(session, tx);
          await this.refreshTokens.revokeAllForSession(session.id, now, tx);
          return {
            ok: false,
            code: AUTH_ERROR_CODES.SESSION_REVOKED,
            message: 'Session invalidated due to credential update.',
          };
        }

        const hashMatches = storedToken.tokenHash.matches(presentedFingerprint);

        // Replay / token reuse detection
        if (!hashMatches || storedToken.isUsed() || storedToken.isRevoked()) {
          session.revoke(SessionRevocationReason.TOKEN_REUSE_DETECTED, now);
          await this.sessions.save(session, tx);
          await this.refreshTokens.revokeAllForSession(session.id, now, tx);
          await this.auditLog.record(
            {
              adminUserId: admin.id,
              sessionId: session.id,
              eventType: AuthAuditEventType.TOKEN_REUSE_DETECTED,
              outcome: AuthAuditOutcome.FAILURE,
              requestId: command.input.requestId,
              ipAddress: command.input.ipAddress,
              metadata: {
                tokenId: storedToken.tokenId,
                tokenFamilyId: session.tokenFamilyId,
              },
            },
            tx,
          );
          return {
            ok: false,
            code: AUTH_ERROR_CODES.TOKEN_REUSE_DETECTED,
            message: 'Refresh token reuse detected. Session has been revoked.',
          };
        }

        if (session.isRevoked()) {
          return {
            ok: false,
            code: AUTH_ERROR_CODES.SESSION_REVOKED,
            message: 'Session has been revoked.',
          };
        }

        if (session.isExpired(now) || storedToken.isExpired(now)) {
          session.revoke(SessionRevocationReason.SESSION_EXPIRED, now);
          await this.sessions.save(session, tx);
          await this.refreshTokens.revokeAllForSession(session.id, now, tx);
          return {
            ok: false,
            code: AUTH_ERROR_CODES.SESSION_EXPIRED,
            message: 'Session has expired. Please sign in again.',
          };
        }

        const nextTokens = await this.authTokens.issueTokenPair({
          adminUserId: admin.id,
          sessionId: session.id,
          tokenFamilyId: session.tokenFamilyId,
          role: admin.role,
          credentialVersion: admin.credentialVersion,
          now,
          sessionAbsoluteExpiresAt: session.absoluteExpiresAt,
        });

        storedToken.markUsed(nextTokens.refreshTokenId, now);
        await this.refreshTokens.save(storedToken, tx);

        const replacementEntity = AdminRefreshTokenEntity.create({
          id: this.idGenerator.generateUuid(),
          sessionId: session.id,
          tokenId: nextTokens.refreshTokenId,
          tokenHash: TokenFingerprintVo.fromRawToken(nextTokens.refreshToken),
          issuedAt: now,
          expiresAt: nextTokens.refreshTokenExpiresAt,
        });
        await this.refreshTokens.create(replacementEntity, tx);

        session.touch(now, nextTokens.refreshTokenExpiresAt);
        await this.sessions.save(session, tx);

        await this.auditLog.record(
          {
            adminUserId: admin.id,
            sessionId: session.id,
            eventType: AuthAuditEventType.TOKEN_REFRESHED,
            outcome: AuthAuditOutcome.SUCCESS,
            requestId: command.input.requestId,
            ipAddress: command.input.ipAddress,
          },
          tx,
        );

        return {
          ok: true,
          result: {
            admin: toAdminProfile(admin),
            sessionId: session.id,
            accessToken: nextTokens.accessToken,
            refreshToken: nextTokens.refreshToken,
            accessTokenExpiresAt: nextTokens.accessTokenExpiresAt.toISOString(),
            refreshTokenExpiresAt: nextTokens.refreshTokenExpiresAt.toISOString(),
          },
        };
      },
    );

    if (!outcome.ok) {
      throw new UnauthorizedApplicationException(outcome.message, outcome.code);
    }

    return outcome.result;
  }
}
