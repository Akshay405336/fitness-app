import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';

import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type PasswordHasherPort } from '@/common/application/ports/password-hasher.port';
import { type TransactionPort } from '@/common/application/ports/transaction.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { superAdminSeedEnvSchema } from '@/config/env.schema';
import {
  AUTH_AUDIT_LOG_PORT,
  type AuthAuditLogPort,
} from '@/modules/auth/application/ports/auth-audit-log.port';
import { AdminUserEntity } from '@/modules/auth/domain/entities/admin-user.entity';
import {
  AdminProvisioningSource,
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
import { EmailVo } from '@/modules/auth/domain/value-objects/email.vo';
import { PasswordHashVo } from '@/modules/auth/domain/value-objects/password-hash.vo';

import { ProvisionSuperAdminCommand } from './provision-super-admin.command';
import { type ProvisionSuperAdminResult } from './provision-super-admin.result';

@CommandHandler(ProvisionSuperAdminCommand)
export class ProvisionSuperAdminHandler implements ICommandHandler<
  ProvisionSuperAdminCommand,
  ProvisionSuperAdminResult
> {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(AUTH_SESSION_REPOSITORY)
    private readonly sessions: AuthSessionRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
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
  ) {}

  async execute(command: ProvisionSuperAdminCommand): Promise<ProvisionSuperAdminResult> {
    const parsed = superAdminSeedEnvSchema.safeParse({
      SUPER_ADMIN_FIRST_NAME: command.input.firstName,
      SUPER_ADMIN_LAST_NAME: command.input.lastName,
      SUPER_ADMIN_EMAIL: command.input.email,
      SUPER_ADMIN_PASSWORD: command.input.password,
    });

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'env',
        message: issue.message,
      }));
      throw new DomainValidationException(
        `Invalid Super Admin seed configuration: ${details.map((d) => d.message).join('; ')}`,
        details,
      );
    }

    const desiredFirstName = parsed.data.SUPER_ADMIN_FIRST_NAME;
    const desiredLastName = parsed.data.SUPER_ADMIN_LAST_NAME;
    const desiredEmail = EmailVo.create(parsed.data.SUPER_ADMIN_EMAIL);
    const desiredPassword = parsed.data.SUPER_ADMIN_PASSWORD;

    return this.transaction.runInTransaction(async (tx) => {
      await this.adminUsers.acquireSeedAdvisoryLock(tx);

      const now = this.clock.now();
      const activeEnvAdmin = await this.adminUsers.findActiveEnvSeeded(tx);

      // Scenario 1: No active environment-managed Super Admin exists
      if (!activeEnvAdmin) {
        const existingByEmail = await this.adminUsers.findByEmail(desiredEmail.value, tx);
        if (existingByEmail) {
          if (existingByEmail.provisioningSource !== AdminProvisioningSource.ENV_SEED) {
            throw new ConflictApplicationException(
              'Target SUPER_ADMIN_EMAIL already belongs to an unrelated administrator account.',
            );
          }

          const newHash = PasswordHashVo.create(await this.passwordHasher.hash(desiredPassword));
          existingByEmail.reactivate({
            firstName: desiredFirstName,
            lastName: desiredLastName,
            passwordHash: newHash,
            now,
          });
          await this.adminUsers.save(existingByEmail, tx);

          const revokedCount = await this.sessions.revokeAllActiveForAdmin(
            existingByEmail.id,
            SessionRevocationReason.CREDENTIALS_ROTATED,
            now,
            tx,
          );
          await this.refreshTokens.revokeAllForAdmin(existingByEmail.id, now, tx);

          await this.auditLog.record(
            {
              adminUserId: existingByEmail.id,
              eventType: AuthAuditEventType.ADMIN_REACTIVATED,
              outcome: AuthAuditOutcome.SUCCESS,
              metadata: { provisioningSource: AdminProvisioningSource.ENV_SEED },
            },
            tx,
          );

          const activeCount = await this.adminUsers.countActiveEnvSeeded(tx);
          return {
            action: 'REACTIVATED',
            activeEnvSeededAdmins: activeCount,
            revokedSessionCount: revokedCount,
          };
        }

        const hash = PasswordHashVo.create(await this.passwordHasher.hash(desiredPassword));
        const newAdmin = AdminUserEntity.createEnvSeeded({
          id: this.idGenerator.generateUuid(),
          firstName: desiredFirstName,
          lastName: desiredLastName,
          email: desiredEmail,
          passwordHash: hash,
          now,
        });
        await this.adminUsers.create(newAdmin, tx);

        await this.auditLog.record(
          {
            adminUserId: newAdmin.id,
            eventType: AuthAuditEventType.ADMIN_SEEDED,
            outcome: AuthAuditOutcome.SUCCESS,
            metadata: { provisioningSource: AdminProvisioningSource.ENV_SEED },
          },
          tx,
        );

        const activeCount = await this.adminUsers.countActiveEnvSeeded(tx);
        return {
          action: 'CREATED',
          activeEnvSeededAdmins: activeCount,
          revokedSessionCount: 0,
        };
      }

      // Scenarios 2, 3, 4: Same email address
      if (activeEnvAdmin.email.value === desiredEmail.value) {
        const passwordMatches = await this.passwordHasher.verify(
          desiredPassword,
          activeEnvAdmin.passwordHash.value,
        );
        const nameChanged =
          activeEnvAdmin.firstName !== desiredFirstName ||
          activeEnvAdmin.lastName !== desiredLastName;

        // Scenario 2: Identical email, name, and password
        if (passwordMatches && !nameChanged) {
          const activeCount = await this.adminUsers.countActiveEnvSeeded(tx);
          return {
            action: 'NO_CHANGES',
            activeEnvSeededAdmins: activeCount,
            revokedSessionCount: 0,
          };
        }

        // Scenario 3: Name changed, password unchanged
        if (passwordMatches && nameChanged) {
          activeEnvAdmin.updateProfile(desiredFirstName, desiredLastName, now);
          await this.adminUsers.save(activeEnvAdmin, tx);

          await this.auditLog.record(
            {
              adminUserId: activeEnvAdmin.id,
              eventType: AuthAuditEventType.ADMIN_PROFILE_UPDATED,
              outcome: AuthAuditOutcome.SUCCESS,
              metadata: { provisioningSource: AdminProvisioningSource.ENV_SEED },
            },
            tx,
          );

          const activeCount = await this.adminUsers.countActiveEnvSeeded(tx);
          return {
            action: 'PROFILE_UPDATED',
            activeEnvSeededAdmins: activeCount,
            revokedSessionCount: 0,
          };
        }

        // Scenario 4: Password changed (with optional name change)
        if (nameChanged) {
          activeEnvAdmin.updateProfile(desiredFirstName, desiredLastName, now);
        }
        const rotatedHash = PasswordHashVo.create(await this.passwordHasher.hash(desiredPassword));
        activeEnvAdmin.rotatePassword(rotatedHash, now);
        await this.adminUsers.save(activeEnvAdmin, tx);

        const revokedCount = await this.sessions.revokeAllActiveForAdmin(
          activeEnvAdmin.id,
          SessionRevocationReason.PASSWORD_CHANGED,
          now,
          tx,
        );
        await this.refreshTokens.revokeAllForAdmin(activeEnvAdmin.id, now, tx);

        await this.auditLog.record(
          {
            adminUserId: activeEnvAdmin.id,
            eventType: AuthAuditEventType.ADMIN_PASSWORD_UPDATED,
            outcome: AuthAuditOutcome.SUCCESS,
            metadata: {
              revokedSessions: revokedCount,
              credentialVersion: activeEnvAdmin.credentialVersion,
            },
          },
          tx,
        );

        const activeCount = await this.adminUsers.countActiveEnvSeeded(tx);
        return {
          action: 'PASSWORD_UPDATED',
          activeEnvSeededAdmins: activeCount,
          revokedSessionCount: revokedCount,
        };
      }

      // Scenario 5: Email address changed
      const existingTarget = await this.adminUsers.findByEmail(desiredEmail.value, tx);
      if (
        existingTarget &&
        existingTarget.provisioningSource !== AdminProvisioningSource.ENV_SEED
      ) {
        throw new ConflictApplicationException(
          'Target SUPER_ADMIN_EMAIL belongs to an unrelated administrator account.',
        );
      }

      activeEnvAdmin.deactivate(now);
      await this.adminUsers.save(activeEnvAdmin, tx);

      const previousRevokedCount = await this.sessions.revokeAllActiveForAdmin(
        activeEnvAdmin.id,
        SessionRevocationReason.CREDENTIALS_ROTATED,
        now,
        tx,
      );
      await this.refreshTokens.revokeAllForAdmin(activeEnvAdmin.id, now, tx);

      await this.auditLog.record(
        {
          adminUserId: activeEnvAdmin.id,
          eventType: AuthAuditEventType.ADMIN_DEACTIVATED,
          outcome: AuthAuditOutcome.SUCCESS,
          metadata: { reason: 'ENV_EMAIL_ROTATED' },
        },
        tx,
      );

      if (existingTarget) {
        const reactivatedHash = PasswordHashVo.create(
          await this.passwordHasher.hash(desiredPassword),
        );
        existingTarget.reactivate({
          firstName: desiredFirstName,
          lastName: desiredLastName,
          passwordHash: reactivatedHash,
          now,
        });
        await this.adminUsers.save(existingTarget, tx);

        const reactivatedRevokedCount = await this.sessions.revokeAllActiveForAdmin(
          existingTarget.id,
          SessionRevocationReason.CREDENTIALS_ROTATED,
          now,
          tx,
        );
        await this.refreshTokens.revokeAllForAdmin(existingTarget.id, now, tx);

        await this.auditLog.record(
          {
            adminUserId: existingTarget.id,
            eventType: AuthAuditEventType.ADMIN_REACTIVATED,
            outcome: AuthAuditOutcome.SUCCESS,
            metadata: { provisioningSource: AdminProvisioningSource.ENV_SEED },
          },
          tx,
        );

        const activeCount = await this.adminUsers.countActiveEnvSeeded(tx);
        return {
          action: 'EMAIL_ROTATED_AND_REACTIVATED',
          activeEnvSeededAdmins: activeCount,
          revokedSessionCount: previousRevokedCount + reactivatedRevokedCount,
        };
      }

      const newHash = PasswordHashVo.create(await this.passwordHasher.hash(desiredPassword));
      const replacementAdmin = AdminUserEntity.createEnvSeeded({
        id: this.idGenerator.generateUuid(),
        firstName: desiredFirstName,
        lastName: desiredLastName,
        email: desiredEmail,
        passwordHash: newHash,
        now,
      });
      await this.adminUsers.create(replacementAdmin, tx);

      await this.auditLog.record(
        {
          adminUserId: replacementAdmin.id,
          eventType: AuthAuditEventType.ADMIN_SEEDED,
          outcome: AuthAuditOutcome.SUCCESS,
          metadata: { provisioningSource: AdminProvisioningSource.ENV_SEED },
        },
        tx,
      );

      const activeCount = await this.adminUsers.countActiveEnvSeeded(tx);
      return {
        action: 'EMAIL_ROTATED',
        activeEnvSeededAdmins: activeCount,
        revokedSessionCount: previousRevokedCount,
      };
    });
  }
}
