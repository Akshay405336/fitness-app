import { type TokenPurpose } from '@/common/application/ports/token-signer.port';

export class JwtInfrastructureError extends Error {
  public readonly isExpired: boolean;

  constructor(message: string, isExpired = false) {
    super(message);
    this.name = 'JwtInfrastructureError';
    this.isExpired = isExpired;
  }
}

export interface JwtSignerSettings {
  purpose: TokenPurpose;
  secret: string;
  expiresIn: string;
}
