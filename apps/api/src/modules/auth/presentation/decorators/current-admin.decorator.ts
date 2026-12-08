import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { type Request } from 'express';

import { type AdminRole } from '@/modules/auth/domain/enums/admin-auth.enums';
import { type AuthenticatedAdmin } from '@/modules/auth/presentation/types/authenticated-admin.type';

export const AUTHENTICATED_ADMIN_REQUEST_KEY = 'authenticatedAdmin';
export const REQUIRED_ADMIN_ROLES_KEY = 'requiredAdminRoles';

export const RequireAdminRoles = (...roles: AdminRole[]) =>
  SetMetadata(REQUIRED_ADMIN_ROLES_KEY, roles);

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedAdmin => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { [AUTHENTICATED_ADMIN_REQUEST_KEY]?: AuthenticatedAdmin }>();
    const admin = request[AUTHENTICATED_ADMIN_REQUEST_KEY];
    if (!admin) {
      throw new UnauthorizedException('Authenticated administrator context is missing.');
    }
    return admin;
  },
);
