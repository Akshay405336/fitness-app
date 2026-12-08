import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

import { LoginHandler } from './application/commands/login/login.handler';
import { LogoutHandler } from './application/commands/logout/logout.handler';
import { LogoutAllHandler } from './application/commands/logout-all/logout-all.handler';
import { ProvisionSuperAdminHandler } from './application/commands/provision-super-admin/provision-super-admin.handler';
import { RefreshTokenHandler } from './application/commands/refresh-token/refresh-token.handler';
import { RevokeSessionHandler } from './application/commands/revoke-session/revoke-session.handler';
import { AUTH_AUDIT_LOG_PORT } from './application/ports/auth-audit-log.port';
import { AUTH_TOKEN_PORT } from './application/ports/auth-token.port';
import { LOGIN_ATTEMPT_PORT } from './application/ports/login-attempt.port';
import { GetCurrentAdminHandler } from './application/queries/get-current-admin/get-current-admin.handler';
import { ListSessionsHandler } from './application/queries/list-sessions/list-sessions.handler';
import { ADMIN_USER_REPOSITORY } from './domain/repositories/admin-user.repository';
import { AUTH_SESSION_REPOSITORY } from './domain/repositories/auth-session.repository';
import { REFRESH_TOKEN_REPOSITORY } from './domain/repositories/refresh-token.repository';
import { JwtAuthTokenAdapter } from './infrastructure/adapters/jwt-auth-token.adapter';
import { PrismaAuthAuditLogAdapter } from './infrastructure/adapters/prisma-auth-audit-log.adapter';
import { PrismaLoginAttemptAdapter } from './infrastructure/adapters/prisma-login-attempt.adapter';
import { PrismaAdminUserRepository } from './infrastructure/persistence/repositories/prisma-admin-user.repository';
import { PrismaAuthSessionRepository } from './infrastructure/persistence/repositories/prisma-auth-session.repository';
import { PrismaRefreshTokenRepository } from './infrastructure/persistence/repositories/prisma-refresh-token.repository';
import { AdminAuthController } from './presentation/controllers/admin-auth.controller';
import { AdminAuthGuard } from './presentation/guards/admin-auth.guard';

const CommandHandlers = [
  ProvisionSuperAdminHandler,
  LoginHandler,
  RefreshTokenHandler,
  LogoutHandler,
  LogoutAllHandler,
  RevokeSessionHandler,
];

const QueryHandlers = [GetCurrentAdminHandler, ListSessionsHandler];

@Module({
  imports: [CqrsModule],
  controllers: [AdminAuthController],
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    AdminAuthGuard,
    PrismaAdminUserRepository,
    PrismaAuthSessionRepository,
    PrismaRefreshTokenRepository,
    JwtAuthTokenAdapter,
    PrismaAuthAuditLogAdapter,
    PrismaLoginAttemptAdapter,
    {
      provide: ADMIN_USER_REPOSITORY,
      useExisting: PrismaAdminUserRepository,
    },
    {
      provide: AUTH_SESSION_REPOSITORY,
      useExisting: PrismaAuthSessionRepository,
    },
    {
      provide: REFRESH_TOKEN_REPOSITORY,
      useExisting: PrismaRefreshTokenRepository,
    },
    {
      provide: AUTH_TOKEN_PORT,
      useExisting: JwtAuthTokenAdapter,
    },
    {
      provide: AUTH_AUDIT_LOG_PORT,
      useExisting: PrismaAuthAuditLogAdapter,
    },
    {
      provide: LOGIN_ATTEMPT_PORT,
      useExisting: PrismaLoginAttemptAdapter,
    },
  ],
  exports: [AdminAuthGuard, AUTH_TOKEN_PORT, ADMIN_USER_REPOSITORY, AUTH_SESSION_REPOSITORY],
})
export class AuthModule {}
