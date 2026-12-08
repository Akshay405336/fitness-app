import { AUTH_ERROR_CODES } from '@fitness/contracts';
import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Request } from 'express';

import { ForbiddenOperationException } from '@/common/application/exceptions/forbidden-operation.exception';
import { UnauthorizedApplicationException } from '@/common/application/exceptions/unauthorized.exception';
import { type ClockPort } from '@/common/application/ports/clock.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import {
  AUTH_TOKEN_PORT,
  type AuthTokenPort,
} from '@/modules/auth/application/ports/auth-token.port';
import { type AdminRole } from '@/modules/auth/domain/enums/admin-auth.enums';
import {
  ADMIN_USER_REPOSITORY,
  type AdminUserRepository,
} from '@/modules/auth/domain/repositories/admin-user.repository';
import {
  AUTH_SESSION_REPOSITORY,
  type AuthSessionRepository,
} from '@/modules/auth/domain/repositories/auth-session.repository';
import {
  AUTHENTICATED_ADMIN_REQUEST_KEY,
  REQUIRED_ADMIN_ROLES_KEY,
} from '@/modules/auth/presentation/decorators/current-admin.decorator';
import { type AuthenticatedAdmin } from '@/modules/auth/presentation/types/authenticated-admin.type';

export function extractBearerToken(authorizationHeader?: string): string | null {
  if (!authorizationHeader) {
    return null;
  }
  const [scheme, token] = authorizationHeader.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token || token.trim().length === 0) {
    return null;
  }
  return token.trim();
}

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(AUTH_TOKEN_PORT)
    private readonly authTokens: AuthTokenPort,
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
    @Inject(AUTH_SESSION_REPOSITORY)
    private readonly sessions: AuthSessionRepository,
    @Inject(INJECTION_TOKENS.CLOCK)
    private readonly clock: ClockPort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { [AUTHENTICATED_ADMIN_REQUEST_KEY]?: AuthenticatedAdmin }>();

    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedApplicationException(
        'Authentication is required.',
        AUTH_ERROR_CODES.AUTHENTICATION_REQUIRED,
      );
    }

    const claims = await this.authTokens.verifyAccessToken(token);
    const now = this.clock.now();

    const admin = await this.adminUsers.findById(claims.sub);
    if (!admin || !admin.isActive()) {
      throw new UnauthorizedApplicationException(
        'Administrator account is inactive or unavailable.',
        AUTH_ERROR_CODES.SESSION_REVOKED,
      );
    }

    if (admin.credentialVersion !== claims.ver) {
      throw new UnauthorizedApplicationException(
        'Credentials have changed. Please sign in again.',
        AUTH_ERROR_CODES.SESSION_REVOKED,
      );
    }

    const session = await this.sessions.findById(claims.sid);
    if (!session || session.adminUserId !== admin.id) {
      throw new UnauthorizedApplicationException(
        'Authentication session is invalid.',
        AUTH_ERROR_CODES.SESSION_REVOKED,
      );
    }

    if (session.isRevoked()) {
      throw new UnauthorizedApplicationException(
        'Authentication session has been revoked.',
        AUTH_ERROR_CODES.SESSION_REVOKED,
      );
    }

    if (session.isExpired(now)) {
      throw new UnauthorizedApplicationException(
        'Authentication session has expired.',
        AUTH_ERROR_CODES.SESSION_EXPIRED,
      );
    }

    if (session.credentialVersion !== admin.credentialVersion) {
      throw new UnauthorizedApplicationException(
        'Session is no longer valid.',
        AUTH_ERROR_CODES.SESSION_REVOKED,
      );
    }

    const requiredRoles = this.reflector.getAllAndOverride<AdminRole[]>(REQUIRED_ADMIN_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(admin.role)) {
      throw new ForbiddenOperationException('You do not have permission to perform this action.');
    }

    request[AUTHENTICATED_ADMIN_REQUEST_KEY] = {
      id: admin.id,
      email: admin.email.value,
      firstName: admin.firstName,
      lastName: admin.lastName,
      role: admin.role,
      sessionId: session.id,
      credentialVersion: admin.credentialVersion,
    };

    return true;
  }
}
