import 'dotenv/config';

import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { CommandBus, CqrsModule } from '@nestjs/cqrs';

import { ClockModule } from '../src/common/infrastructure/clock/clock.module';
import { CryptoModule } from '../src/common/infrastructure/crypto/crypto.module';
import { DatabaseModule } from '../src/common/infrastructure/database/database.module';
import { PrismaService } from '../src/common/infrastructure/database/prisma.service';
import { AppConfigModule } from '../src/config/config.module';
import { ProvisionSuperAdminCommand } from '../src/modules/auth/application/commands/provision-super-admin/provision-super-admin.command';
import { ProvisionSuperAdminHandler } from '../src/modules/auth/application/commands/provision-super-admin/provision-super-admin.handler';
import { type ProvisionSuperAdminResult } from '../src/modules/auth/application/commands/provision-super-admin/provision-super-admin.result';
import { AUTH_AUDIT_LOG_PORT } from '../src/modules/auth/application/ports/auth-audit-log.port';
import { ADMIN_USER_REPOSITORY } from '../src/modules/auth/domain/repositories/admin-user.repository';
import { AUTH_SESSION_REPOSITORY } from '../src/modules/auth/domain/repositories/auth-session.repository';
import { REFRESH_TOKEN_REPOSITORY } from '../src/modules/auth/domain/repositories/refresh-token.repository';
import { PrismaAuthAuditLogAdapter } from '../src/modules/auth/infrastructure/adapters/prisma-auth-audit-log.adapter';
import { PrismaAdminUserRepository } from '../src/modules/auth/infrastructure/persistence/repositories/prisma-admin-user.repository';
import { PrismaAuthSessionRepository } from '../src/modules/auth/infrastructure/persistence/repositories/prisma-auth-session.repository';
import { PrismaRefreshTokenRepository } from '../src/modules/auth/infrastructure/persistence/repositories/prisma-refresh-token.repository';

@Module({
  imports: [AppConfigModule, ClockModule, DatabaseModule, CryptoModule, CqrsModule],
  providers: [
    ProvisionSuperAdminHandler,
    {
      provide: PrismaAdminUserRepository,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new PrismaAdminUserRepository(prisma),
    },
    {
      provide: PrismaAuthSessionRepository,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new PrismaAuthSessionRepository(prisma),
    },
    {
      provide: PrismaRefreshTokenRepository,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new PrismaRefreshTokenRepository(prisma),
    },
    {
      provide: PrismaAuthAuditLogAdapter,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new PrismaAuthAuditLogAdapter(prisma),
    },
    { provide: ADMIN_USER_REPOSITORY, useExisting: PrismaAdminUserRepository },
    { provide: AUTH_SESSION_REPOSITORY, useExisting: PrismaAuthSessionRepository },
    { provide: REFRESH_TOKEN_REPOSITORY, useExisting: PrismaRefreshTokenRepository },
    { provide: AUTH_AUDIT_LOG_PORT, useExisting: PrismaAuthAuditLogAdapter },
  ],
})
class SeedModule {}

/**
 * Thin database seed entry point.
 * Dispatches ProvisionSuperAdminCommand inside an isolated NestJS application context
 * and prints only safe summary metadata (never passwords, hashes, or tokens).
 */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(SeedModule, {
    logger: ['error', 'warn'],
  });

  try {
    // Ensure ConfigService is loaded and validated before dispatching command.
    app.get(ConfigService);
    const commandBus = app.get(CommandBus);
    const result = await commandBus.execute<ProvisionSuperAdminCommand, ProvisionSuperAdminResult>(
      new ProvisionSuperAdminCommand({
        firstName: process.env['SUPER_ADMIN_FIRST_NAME'],
        lastName: process.env['SUPER_ADMIN_LAST_NAME'],
        email: process.env['SUPER_ADMIN_EMAIL'],
        password: process.env['SUPER_ADMIN_PASSWORD'],
      }),
    );

    console.info('Super Admin provisioning completed.');
    console.info(`Action: ${result.action}`);
    console.info(`Active environment-managed administrators: ${result.activeEnvSeededAdmins}`);
    console.info(`Previous sessions revoked: ${result.revokedSessionCount}`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Super Admin provisioning failed.';
  console.error(`Seed aborted: ${message}`);
  process.exitCode = 1;
});
