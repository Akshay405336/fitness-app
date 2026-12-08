import { type AdminRole } from '@/modules/auth/domain/enums/admin-auth.enums';

export const AUTH_TOKEN_PORT = Symbol('AUTH_TOKEN_PORT');

export interface AccessTokenClaims {
  sub: string;
  sid: string;
  jti: string;
  role: AdminRole;
  ver: number;
  tokenType: 'access';
}

export interface RefreshTokenClaims {
  sub: string;
  sid: string;
  jti: string;
  familyId: string;
  ver: number;
  tokenType: 'refresh';
}

export interface IssuedAuthTokens {
  accessToken: string;
  refreshToken: string;
  refreshTokenId: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
}

export interface AuthTokenPort {
  issueTokenPair(params: {
    adminUserId: string;
    sessionId: string;
    tokenFamilyId: string;
    role: AdminRole;
    credentialVersion: number;
    now: Date;
    sessionAbsoluteExpiresAt: Date;
  }): Promise<IssuedAuthTokens>;

  verifyAccessToken(token: string): Promise<AccessTokenClaims>;

  verifyRefreshToken(token: string): Promise<RefreshTokenClaims>;

  getRefreshTokenTtlMs(): number;
}
