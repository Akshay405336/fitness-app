import { Entity } from '@/common/domain/entity';

import { type TokenFingerprintVo } from '../value-objects/token-fingerprint.vo';

export interface AdminRefreshTokenProps {
  sessionId: string;
  tokenId: string;
  tokenHash: TokenFingerprintVo;
  issuedAt: Date;
  expiresAt: Date;
  usedAt: Date | null;
  revokedAt: Date | null;
  replacedByTokenId: string | null;
}

export class AdminRefreshTokenEntity extends Entity<AdminRefreshTokenProps> {
  private constructor(id: string, props: AdminRefreshTokenProps) {
    super(id, props);
  }

  static create(params: {
    id: string;
    sessionId: string;
    tokenId: string;
    tokenHash: TokenFingerprintVo;
    issuedAt: Date;
    expiresAt: Date;
  }): AdminRefreshTokenEntity {
    return new AdminRefreshTokenEntity(params.id, {
      sessionId: params.sessionId,
      tokenId: params.tokenId,
      tokenHash: params.tokenHash,
      issuedAt: params.issuedAt,
      expiresAt: params.expiresAt,
      usedAt: null,
      revokedAt: null,
      replacedByTokenId: null,
    });
  }

  static reconstitute(id: string, props: AdminRefreshTokenProps): AdminRefreshTokenEntity {
    return new AdminRefreshTokenEntity(id, props);
  }

  get sessionId(): string {
    return this.props.sessionId;
  }

  get tokenId(): string {
    return this.props.tokenId;
  }

  get tokenHash(): TokenFingerprintVo {
    return this.props.tokenHash;
  }

  get issuedAt(): Date {
    return this.props.issuedAt;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  get usedAt(): Date | null {
    return this.props.usedAt;
  }

  get revokedAt(): Date | null {
    return this.props.revokedAt;
  }

  get replacedByTokenId(): string | null {
    return this.props.replacedByTokenId;
  }

  isUsed(): boolean {
    return this.props.usedAt !== null;
  }

  isRevoked(): boolean {
    return this.props.revokedAt !== null;
  }

  isExpired(now: Date): boolean {
    return now.getTime() >= this.props.expiresAt.getTime();
  }

  markUsed(replacedByTokenId: string, now: Date): void {
    this.props.usedAt = now;
    this.props.replacedByTokenId = replacedByTokenId;
  }

  revoke(now: Date): void {
    if (this.props.revokedAt === null) {
      this.props.revokedAt = now;
    }
  }
}
