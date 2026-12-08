import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';

import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import {
  type SignTokenOptions,
  type TokenPurpose,
  type TokenSignerPort,
  type VerifiedTokenPayload,
  type VerifyTokenOptions,
} from '@/common/application/ports/token-signer.port';
import { type JwtConfig } from '@/config/jwt.config';

import { JwtInfrastructureError } from './jwt-token.types';

const ALLOWED_JWT_ALGORITHM = 'HS256' as const;

@Injectable()
export class JwtTokenService implements TokenSignerPort {
  private readonly config: JwtConfig;

  constructor(
    private readonly jwtService: JwtService,
    configService: ConfigService,
  ) {
    this.config = configService.getOrThrow<JwtConfig>('jwt');
  }

  async sign(options: SignTokenOptions): Promise<string> {
    this.assertEnabled();

    const secret = this.resolveSecret(options.purpose);
    const expiresIn =
      options.expiresIn ??
      (options.purpose === 'refresh' ? this.config.refreshExpiresIn : this.config.accessExpiresIn);

    const payload: Record<string, unknown> = {
      ...(options.claims ?? {}),
      purpose: options.purpose,
    };

    const signOptions: JwtSignOptions = {
      secret,
      algorithm: ALLOWED_JWT_ALGORITHM,
      subject: options.subject,
      issuer: options.issuer ?? this.config.issuer,
      audience: options.audience ?? this.config.audience,
      expiresIn: expiresIn as JwtSignOptions['expiresIn'],
      ...(options.jwtId ? { jwtid: options.jwtId } : {}),
    };

    return this.jwtService.signAsync(payload, signOptions);
  }

  async verify(token: string, options: VerifyTokenOptions): Promise<VerifiedTokenPayload> {
    this.assertEnabled();

    const secret = this.resolveSecret(options.purpose);

    let decoded: VerifiedTokenPayload;
    try {
      decoded = await this.jwtService.verifyAsync<VerifiedTokenPayload>(token, {
        secret,
        algorithms: [ALLOWED_JWT_ALGORITHM],
        issuer: options.issuer ?? this.config.issuer,
        audience: options.audience ?? this.config.audience,
      });
    } catch (error) {
      const isExpired = error instanceof Error && error.name === 'TokenExpiredError';
      const reason = error instanceof Error ? error.message : 'Token verification failed';
      throw new JwtInfrastructureError(reason, isExpired);
    }

    if (decoded.purpose !== options.purpose) {
      throw new JwtInfrastructureError(`Invalid token purpose: expected '${options.purpose}'.`);
    }

    if (!decoded.sub || typeof decoded.sub !== 'string') {
      throw new JwtInfrastructureError('Token is missing a valid subject claim.');
    }

    return decoded;
  }

  private assertEnabled(): void {
    if (!this.config.enabled) {
      throw new DependencyUnavailableException(
        'JWT infrastructure is disabled. Set JWT_ENABLED=true and configure signing secrets.',
      );
    }
  }

  private resolveSecret(purpose: TokenPurpose): string {
    const secret = purpose === 'refresh' ? this.config.refreshSecret : this.config.accessSecret;

    if (!secret) {
      throw new DependencyUnavailableException(
        `JWT secret for purpose '${purpose}' is not configured.`,
      );
    }

    return secret;
  }
}
