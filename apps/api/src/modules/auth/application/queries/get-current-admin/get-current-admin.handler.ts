import { AUTH_ERROR_CODES } from '@fitness/contracts';
import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { UnauthorizedApplicationException } from '@/common/application/exceptions/unauthorized.exception';
import { toAdminProfile } from '@/modules/auth/application/services/auth-profile.mapper';
import {
  ADMIN_USER_REPOSITORY,
  type AdminUserRepository,
} from '@/modules/auth/domain/repositories/admin-user.repository';

import { GetCurrentAdminQuery } from './get-current-admin.query';
import { type GetCurrentAdminResult } from './get-current-admin.result';

@QueryHandler(GetCurrentAdminQuery)
export class GetCurrentAdminHandler implements IQueryHandler<
  GetCurrentAdminQuery,
  GetCurrentAdminResult
> {
  constructor(
    @Inject(ADMIN_USER_REPOSITORY)
    private readonly adminUsers: AdminUserRepository,
  ) {}

  async execute(query: GetCurrentAdminQuery): Promise<GetCurrentAdminResult> {
    const admin = await this.adminUsers.findById(query.adminUserId);
    if (!admin || !admin.isActive()) {
      throw new UnauthorizedApplicationException(
        'Administrator account is unavailable.',
        AUTH_ERROR_CODES.AUTHENTICATION_REQUIRED,
      );
    }
    return toAdminProfile(admin);
  }
}
