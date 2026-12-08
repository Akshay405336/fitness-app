import { AUTH_ERROR_CODES } from '@fitness/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { UnauthorizedApplicationException } from '@/common/application/exceptions/unauthorized.exception';
import { type IdGeneratorPort } from '@/common/application/ports/id-generator.port';
import { type TokenSignerPort } from '@/common/application/ports/token-signer.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { JwtInfrastructureError } from '@/common/infrastructure/jwt/jwt-token.types';
import { type JwtConfig } from '@/config/jwt.config';
import {
  type AccessTokenClaims,
  type AuthTokenPort,
  type IssuedAuthTokens,
  type RefreshTokenClaims,
} from '@/modules/auth/application/ports/auth-token.port';
import { AdminRole } from '@/modules/auth/domain/enums/admin-auth.enums';

const DURATION_UNITS_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export function parseDurationToMs(duration: string): number {
  const match = /^(\d+)(ms|s|m|h|d)$/i.exec(duration.trim());
  if (!match || !match[1] || !match[2]) {
    throw new Error(`Invalid duration format: '${duration}'`);
  }
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multiplier = DURATION_UNITS_MS[unit];
  if (!multiplier || amount <= 0) {
    throw new Error(`Invalid duration value: '${duration}'`);
  }
  return amount * multiplier;
}

@Injectable()
export class JwtAuthTokenAdapter implements AuthTokenPort {
  private readonly jwtCfg: JwtConfig;
  private readonly accessTtlMs: number;
  private readonly refreshTtlMs: number;

  constructor(
    @Inject(INJECTION_TOKENS.TOKEN_SIGNER)
    private readonly tokenSigner: TokenSignerPort,
    @Inject(INJECTION_TOKENS.ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    configService: ConfigService,
  ) {
    this.jwtCfg = configService.getOrThrow<JwtConfig>('jwt');
    this.accessTtlMs = parseDurationToMs(this.jwtCfg.accessExpiresIn);
    this.refreshTtlMs = parseDurationToMs(this.jwtCfg.refreshExpiresIn);
  }

  getRefreshTokenTtlMs(): number {
    return this.refreshTtlMs;
  }

  async issueTokenPair(params: {
    adminUserId: string;
    sessionId: string;
    tokenFamilyId: string;
    role: AdminRole;
    credentialVersion: number;
    now: Date;
    sessionAbsoluteExpiresAt: Date;
  }): Promise<IssuedAuthTokens> {
    const accessTokenId = this.idGenerator.generateUuid();
    const refreshTokenId = this.idGenerator.generateUuid();

    const accessTokenExpiresAt = new Date(params.now.getTime() + this.accessTtlMs);
    const candidateRefreshExpiryMs = params.now.getTime() + this.refreshTtlMs;
    const cappedRefreshExpiryMs = Math.min(
      candidateRefreshExpiryMs,
      params.sessionAbsoluteExpiresAt.getTime(),
    );
    const refreshTokenExpiresAt = new Date(cappedRefreshExpiryMs);
    const remainingRefreshSeconds = Math.max(
      1,
      Math.floor((cappedRefreshExpiryMs - params.now.getTime()) / 1000),
    );

    const [accessToken, refreshToken] = await Promise.all([
      this.tokenSigner.sign({
        subject: params.adminUserId,
        purpose: 'access',
        jwtId: accessTokenId,
        expiresIn: this.jwtCfg.accessExpiresIn,
        claims: {
          sid: params.sessionId,
          role: params.role,
          ver: params.credentialVersion,
          tokenType: 'access',
        },
      }),
      this.tokenSigner.sign({
        subject: params.adminUserId,
        purpose: 'refresh',
        jwtId: refreshTokenId,
        expiresIn: `${remainingRefreshSeconds}s`,
        claims: {
          sid: params.sessionId,
          familyId: params.tokenFamilyId,
          ver: params.credentialVersion,
          tokenType: 'refresh',
        },
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      refreshTokenId,
      accessTokenExpiresAt,
      refreshTokenExpiresAt,
    };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenClaims> {
    try {
      const payload = await this.tokenSigner.verify(token, { purpose: 'access' });
      const sid = payload['sid'];
      const jti = payload.jti;
      const role = payload['role'];
      const ver = payload['ver'];
      const tokenType = payload['tokenType'];

      if (
        tokenType !== 'access' ||
        typeof sid !== 'string' ||
        typeof jti !== 'string' ||
        role !== AdminRole.SUPER_ADMIN ||
        typeof ver !== 'number'
      ) {
        throw new UnauthorizedApplicationException(
          'Access token payload is invalid.',
          AUTH_ERROR_CODES.INVALID_ACCESS_TOKEN,
        );
      }

      return {
        sub: payload.sub,
        sid,
        jti,
        role,
        ver,
        tokenType: 'access',
      };
    } catch (error) {
      if (error instanceof UnauthorizedApplicationException) {
        throw error;
      }
      if (error instanceof JwtInfrastructureError && error.isExpired) {
        throw new UnauthorizedApplicationException(
          'Access token has expired.',
          AUTH_ERROR_CODES.ACCESS_TOKEN_EXPIRED,
        );
      }
      throw new UnauthorizedApplicationException(
        'Access token is invalid.',
        AUTH_ERROR_CODES.INVALID_ACCESS_TOKEN,
      );
    }
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenClaims> {
    try {
      const payload = await this.tokenSigner.verify(token, { purpose: 'refresh' });
      const sid = payload['sid'];
      const jti = payload.jti;
      const familyId = payload['familyId'];
      const ver = payload['ver'];
      const tokenType = payload['tokenType'];

      if (
        tokenType !== 'refresh' ||
        typeof sid !== 'string' ||
        typeof jti !== 'string' ||
        typeof familyId !== 'string' ||
        typeof ver !== 'number'
      ) {
        throw new UnauthorizedApplicationException(
          'Refresh token payload is invalid.',
          AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,
        );
      }

      return {
        sub: payload.sub,
        sid,
        jti,
        familyId,
        ver,
        tokenType: 'refresh',
      };
    } catch (error) {
      if (error instanceof UnauthorizedApplicationException) {
        throw error;
      }
      if (error instanceof JwtInfrastructureError && error.isExpired) {
        throw new UnauthorizedApplicationException(
          'Refresh token has expired.',
          AUTH_ERROR_CODES.REFRESH_TOKEN_EXPIRED,
        );
      }
      throw new UnauthorizedApplicationException(
        'Refresh token is invalid.',
        AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,
      );
    }
  }
}
