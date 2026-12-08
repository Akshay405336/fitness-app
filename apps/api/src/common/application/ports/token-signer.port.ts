export type TokenPurpose = 'access' | 'refresh' | 'purpose';

export interface SignTokenOptions {
  subject: string;
  purpose: TokenPurpose;
  expiresIn?: string;
  audience?: string;
  issuer?: string;
  jwtId?: string;
  claims?: Record<string, unknown>;
}

export interface VerifyTokenOptions {
  purpose: TokenPurpose;
  audience?: string;
  issuer?: string;
}

export interface VerifiedTokenPayload {
  sub: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  iat?: number;
  jti?: string;
  purpose?: string;
  [key: string]: unknown;
}

export interface TokenSignerPort {
  sign(options: SignTokenOptions): Promise<string>;
  verify(token: string, options: VerifyTokenOptions): Promise<VerifiedTokenPayload>;
}
