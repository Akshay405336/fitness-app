import { createHash } from 'node:crypto';

import { AUTH_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { RateLimitApplicationException } from '@/common/application/exceptions/rate-limit.exception';
import { UnauthorizedApplicationException } from '@/common/application/exceptions/unauthorized.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type PasswordHasherPort } from '@/common/application/ports/password-hasher.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { type AuthConfig } from '@/config/auth.config';
import {
  AUTH_AUDIT_LOG_PORT,
  type AuthAuditLogPort,
} from '@/modules/auth/application/ports/auth-audit-log.port';
import {
  AUTH_TOKEN_PORT,
  type AuthTokenPort,
} from '@/modules/auth/application/ports/auth-token.port';
import {
  LOGIN_ATTEMPT_PORT,
  type LoginAttemptPort,
} from '@/modules/auth/application/ports/login-attempt.port';
import { toAdminProfile } from '@/modules/auth/application/services/auth-profile.mapper';
import { parseUserAgentInfo } from '@/modules/auth/application/services/user-agent-parser';
import { AdminAuthSessionEntity } from '@/modules/auth/domain/entities/admin-auth-session.entity';
import { AdminRefreshTokenEntity } from '@/modules/auth/domain/entities/admin-refresh-token.entity';
import { AuthAuditEventType, AuthAuditOutcome } from '@/modules/auth/domain/enums/admin-auth.enums';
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
import { EmailVo } from '@/modules/auth/domain/value-objects/email.vo';
import { TokenFingerprintVo } from '@/modules/auth/domain/value-objects/token-fingerprint.vo';

import { LoginCommand } from './login.command';
import { type LoginResult } from './login.result';

// Valid Argon2id hash used purely for constant-effort timing mitigation when email is unknown.
const DUMMY_ARGON2ID_HASH =
  '$argon2id$v=19$m=65536,t=3,p=1$c2FsdHlzYWx0eXNhbHQxMg$4Q5s+f6Z1X8cQ9W+b1v8v+V8Y7n0G1kZ9W6M0m2tQ8s';

@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand, LoginResult> {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(AUTH_SESSION_REPOSITORY)
    private readonly sessions: AuthSessionRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
    @Inject(AUTH_TOKEN_PORT)
    private readonly authTokens: AuthTokenPort,
    @Inject(LOGIN_ATTEMPT_PORT)
    private readonly loginAttempts: LoginAttemptPort,
    @Inject(AUTH_AUDIT_LOG_PORT)
    private readonly auditLog: AuthAuditLogPort,
    @Inject(INJECTION_TOKENS.PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(INJECTION_TOKENS.TRANSACTION_PORT)
    private readonly transaction: TransactionPort,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    private readonly configService: ConfigService,
  ) {}

  async execute(command: LoginCommand): Promise<LoginResult> {
    const authCfg = this.configService.getOrThrow<AuthConfig>('auth');
    const now = this.clock.now();
    const email = EmailVo.create(command.input.email);
    const accountIdentifierHash = createHash('sha256').update(email.value, 'utf8').digest('hex');

    const lockStatus = await this.loginAttempts.checkLockStatus({
      accountIdentifierHash,
      ipAddress: command.input.ipAddress,
      now,
    });

    if (lockStatus.isLocked) {
      await this.auditLog.record({
        eventType: AuthAuditEventType.LOGIN_RATE_LIMITED,
        outcome: AuthAuditOutcome.FAILURE,
        requestId: command.input.requestId,
        ipAddress: command.input.ipAddress,
        metadata: { retryAfterSeconds: lockStatus.retryAfterSeconds },
      });
      throw new RateLimitApplicationException(
        'Too many failed login attempts. Please try again later.',
        AUTH_ERROR_CODES.TOO_MANY_LOGIN_ATTEMPTS,
        lockStatus.retryAfterSeconds,
      );
    }

    const admin = await this.adminUsers.findByEmail(email.value);

    const passwordMatches = admin
      ? await this.passwordHasher.verify(command.input.password, admin.passwordHash.value)
      : await this.passwordHasher.verify(command.input.password, DUMMY_ARGON2ID_HASH);

    if (!admin || !passwordMatches || !admin.isActive()) {
      const failureLock = await this.loginAttempts.recordFailedAttempt({
        accountIdentifierHash,
        ipAddress: command.input.ipAddress,
        now,
        maxAttempts: authCfg.maxLoginAttempts,
        lockDurationMinutes: authCfg.loginLockDurationMinutes,
      });

      await this.auditLog.record({
        adminUserId: admin?.id ?? null,
        eventType: AuthAuditEventType.LOGIN_FAILED,
        outcome: AuthAuditOutcome.FAILURE,
        requestId: command.input.requestId,
        ipAddress: command.input.ipAddress,
        metadata: {
          reason: !admin
            ? 'UNKNOWN_ACCOUNT'
            : !passwordMatches
              ? 'INVALID_PASSWORD'
              : 'INACTIVE_ACCOUNT',
          locked: failureLock.isLocked,
        },
      });

      throw new UnauthorizedApplicationException(
        'Invalid email or password.',
        AUTH_ERROR_CODES.INVALID_CREDENTIALS,
      );
    }

    const sessionId = this.idGenerator.generateUuid();
    const tokenFamilyId = this.idGenerator.generateUuid();
    const absoluteExpiresAt = new Date(
      now.getTime() + authCfg.sessionAbsoluteLifetimeDays * 24 * 60 * 60 * 1000,
    );
    const uaInfo = parseUserAgentInfo(command.input.userAgent);

    const tokens = await this.authTokens.issueTokenPair({
      adminUserId: admin.id,
      sessionId,
      tokenFamilyId,
      role: admin.role,
      credentialVersion: admin.credentialVersion,
      now,
      sessionAbsoluteExpiresAt: absoluteExpiresAt,
    });

    const session = AdminAuthSessionEntity.create({
      id: sessionId,
      adminUserId: admin.id,
      tokenFamilyId,
      credentialVersion: admin.credentialVersion,
      userAgent: command.input.userAgent ? command.input.userAgent.slice(0, 512) : null,
      ipAddress: command.input.ipAddress,
      deviceName: uaInfo.deviceName,
      expiresAt: tokens.refreshTokenExpiresAt,
      absoluteExpiresAt,
      now,
    });

    const refreshTokenRecord = AdminRefreshTokenEntity.create({
      id: this.idGenerator.generateUuid(),
      sessionId,
      tokenId: tokens.refreshTokenId,
      tokenHash: TokenFingerprintVo.fromRawToken(tokens.refreshToken),
      issuedAt: now,
      expiresAt: tokens.refreshTokenExpiresAt,
    });

    admin.recordLogin(now);

    await this.transaction.runInTransaction(async (tx) => {
      await this.sessions.create(session, tx);
      await this.refreshTokens.create(refreshTokenRecord, tx);
      await this.adminUsers.save(admin, tx);
      await this.auditLog.record(
        {
          adminUserId: admin.id,
          sessionId,
          eventType: AuthAuditEventType.LOGIN_SUCCESS,
          outcome: AuthAuditOutcome.SUCCESS,
          requestId: command.input.requestId,
          ipAddress: command.input.ipAddress,
        },
        tx,
      );
    });

    await this.loginAttempts.resetAttempts({
      accountIdentifierHash,
      ipAddress: command.input.ipAddress,
    });

    return {
      admin: toAdminProfile(admin),
      sessionId,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessTokenExpiresAt: tokens.accessTokenExpiresAt.toISOString(),
      refreshTokenExpiresAt: tokens.refreshTokenExpiresAt.toISOString(),
    };
  }
}
