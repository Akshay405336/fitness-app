import { Entity } from '@/common/domain/entity';

import { type SessionRevocationReason } from '../enums/admin-auth.enums';

export interface AdminAuthSessionProps {
  adminUserId: string;
  tokenFamilyId: string;
  credentialVersion: number;
  userAgent: string | null;
  ipAddress: string | null;
  deviceName: string | null;
  createdAt: Date;
  lastUsedAt: Date;
  expiresAt: Date;
  absoluteExpiresAt: Date;
  revokedAt: Date | null;
  revocationReason: SessionRevocationReason | null;
  updatedAt: Date;
}

export class AdminAuthSessionEntity extends Entity<AdminAuthSessionProps> {
  private constructor(id: string, props: AdminAuthSessionProps) {
    super(id, props);
  }

  static create(params: {
    id: string;
    adminUserId: string;
    tokenFamilyId: string;
    credentialVersion: number;
    userAgent: string | null;
    ipAddress: string | null;
    deviceName: string | null;
    expiresAt: Date;
    absoluteExpiresAt: Date;
    now: Date;
  }): AdminAuthSessionEntity {
    return new AdminAuthSessionEntity(params.id, {
      adminUserId: params.adminUserId,
      tokenFamilyId: params.tokenFamilyId,
      credentialVersion: params.credentialVersion,
      userAgent: params.userAgent,
      ipAddress: params.ipAddress,
      deviceName: params.deviceName,
      createdAt: params.now,
      lastUsedAt: params.now,
      expiresAt: params.expiresAt,
      absoluteExpiresAt: params.absoluteExpiresAt,
      revokedAt: null,
      revocationReason: null,
      updatedAt: params.now,
    });
  }

  static reconstitute(id: string, props: AdminAuthSessionProps): AdminAuthSessionEntity {
    return new AdminAuthSessionEntity(id, props);
  }

  get adminUserId(): string {
    return this.props.adminUserId;
  }

  get tokenFamilyId(): string {
    return this.props.tokenFamilyId;
  }

  get credentialVersion(): number {
    return this.props.credentialVersion;
  }

  get userAgent(): string | null {
    return this.props.userAgent;
  }

  get ipAddress(): string | null {
    return this.props.ipAddress;
  }

  get deviceName(): string | null {
    return this.props.deviceName;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get lastUsedAt(): Date {
    return this.props.lastUsedAt;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  get absoluteExpiresAt(): Date {
    return this.props.absoluteExpiresAt;
  }

  get revokedAt(): Date | null {
    return this.props.revokedAt;
  }

  get revocationReason(): SessionRevocationReason | null {
    return this.props.revocationReason;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  isRevoked(): boolean {
    return this.props.revokedAt !== null;
  }

  isExpired(now: Date): boolean {
    return (
      now.getTime() >= this.props.expiresAt.getTime() ||
      now.getTime() >= this.props.absoluteExpiresAt.getTime()
    );
  }

  isValidFor(now: Date, expectedCredentialVersion: number): boolean {
    return (
      !this.isRevoked() &&
      !this.isExpired(now) &&
      this.props.credentialVersion === expectedCredentialVersion
    );
  }

  touch(now: Date, candidateExpiresAt: Date): void {
    const cappedExpiresAt =
      candidateExpiresAt.getTime() > this.props.absoluteExpiresAt.getTime()
        ? this.props.absoluteExpiresAt
        : candidateExpiresAt;

    this.props.lastUsedAt = now;
    this.props.expiresAt = cappedExpiresAt;
    this.props.updatedAt = now;
  }

  revoke(reason: SessionRevocationReason, now: Date): void {
    if (this.props.revokedAt !== null) {
      return;
    }
    this.props.revokedAt = now;
    this.props.revocationReason = reason;
    this.props.updatedAt = now;
  }
}
