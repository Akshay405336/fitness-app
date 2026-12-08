import { Entity } from '@/common/domain/entity';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import { AdminProvisioningSource, AdminRole, AdminStatus } from '../enums/admin-auth.enums';
import { type EmailVo } from '../value-objects/email.vo';
import { type PasswordHashVo } from '../value-objects/password-hash.vo';

export interface AdminUserProps {
  firstName: string;
  lastName: string;
  email: EmailVo;
  passwordHash: PasswordHashVo;
  role: AdminRole;
  status: AdminStatus;
  provisioningSource: AdminProvisioningSource;
  credentialVersion: number;
  lastLoginAt: Date | null;
  passwordChangedAt: Date | null;
  deactivatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function validateName(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 100) {
    throw new DomainValidationException(`${field} must be between 1 and 100 characters.`, [
      { field, message: `${field} must be between 1 and 100 characters.` },
    ]);
  }
  return trimmed;
}

export class AdminUserEntity extends Entity<AdminUserProps> {
  private constructor(id: string, props: AdminUserProps) {
    super(id, props);
  }

  static createEnvSeeded(params: {
    id: string;
    firstName: string;
    lastName: string;
    email: EmailVo;
    passwordHash: PasswordHashVo;
    now: Date;
  }): AdminUserEntity {
    return new AdminUserEntity(params.id, {
      firstName: validateName(params.firstName, 'firstName'),
      lastName: validateName(params.lastName, 'lastName'),
      email: params.email,
      passwordHash: params.passwordHash,
      role: AdminRole.SUPER_ADMIN,
      status: AdminStatus.ACTIVE,
      provisioningSource: AdminProvisioningSource.ENV_SEED,
      credentialVersion: 1,
      lastLoginAt: null,
      passwordChangedAt: params.now,
      deactivatedAt: null,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  static reconstitute(id: string, props: AdminUserProps): AdminUserEntity {
    return new AdminUserEntity(id, props);
  }

  get firstName(): string {
    return this.props.firstName;
  }

  get lastName(): string {
    return this.props.lastName;
  }

  get email(): EmailVo {
    return this.props.email;
  }

  get passwordHash(): PasswordHashVo {
    return this.props.passwordHash;
  }

  get role(): AdminRole {
    return this.props.role;
  }

  get status(): AdminStatus {
    return this.props.status;
  }

  get provisioningSource(): AdminProvisioningSource {
    return this.props.provisioningSource;
  }

  get credentialVersion(): number {
    return this.props.credentialVersion;
  }

  get lastLoginAt(): Date | null {
    return this.props.lastLoginAt;
  }

  get passwordChangedAt(): Date | null {
    return this.props.passwordChangedAt;
  }

  get deactivatedAt(): Date | null {
    return this.props.deactivatedAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  isActive(): boolean {
    return this.props.status === AdminStatus.ACTIVE;
  }

  updateProfile(firstName: string, lastName: string, now: Date): void {
    this.props.firstName = validateName(firstName, 'firstName');
    this.props.lastName = validateName(lastName, 'lastName');
    this.props.updatedAt = now;
  }

  rotatePassword(newPasswordHash: PasswordHashVo, now: Date): void {
    this.props.passwordHash = newPasswordHash;
    this.props.passwordChangedAt = now;
    this.props.credentialVersion += 1;
    this.props.updatedAt = now;
  }

  deactivate(now: Date): void {
    this.props.status = AdminStatus.INACTIVE;
    this.props.deactivatedAt = now;
    this.props.credentialVersion += 1;
    this.props.updatedAt = now;
  }

  reactivate(params: {
    firstName: string;
    lastName: string;
    passwordHash: PasswordHashVo;
    now: Date;
  }): void {
    this.props.firstName = validateName(params.firstName, 'firstName');
    this.props.lastName = validateName(params.lastName, 'lastName');
    this.props.passwordHash = params.passwordHash;
    this.props.status = AdminStatus.ACTIVE;
    this.props.deactivatedAt = null;
    this.props.passwordChangedAt = params.now;
    this.props.credentialVersion += 1;
    this.props.updatedAt = params.now;
  }

  recordLogin(now: Date): void {
    this.props.lastLoginAt = now;
    this.props.updatedAt = now;
  }
}
