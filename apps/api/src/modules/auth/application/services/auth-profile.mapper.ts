import { type AdminProfile } from '@fitness/contracts';

import { type AdminUserEntity } from '@/modules/auth/domain/entities/admin-user.entity';

export function toAdminProfile(admin: AdminUserEntity): AdminProfile {
  return {
    id: admin.id,
    firstName: admin.firstName,
    lastName: admin.lastName,
    email: admin.email.value,
    role: admin.role,
    status: admin.status,
    lastLoginAt: admin.lastLoginAt ? admin.lastLoginAt.toISOString() : null,
    passwordChangedAt: admin.passwordChangedAt ? admin.passwordChangedAt.toISOString() : null,
    createdAt: admin.createdAt.toISOString(),
  };
}
