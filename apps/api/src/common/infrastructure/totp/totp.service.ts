import { Injectable } from '@nestjs/common';
import * as OTPAuth from 'otpauth';

import { type TotpGenerationResult, type TotpPort } from '@/common/application/ports/totp.port';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import {
  DEFAULT_TOTP_DIGITS,
  DEFAULT_TOTP_ISSUER,
  DEFAULT_TOTP_PERIOD_SECONDS,
  MAX_TOTP_VERIFICATION_WINDOW,
} from './totp.types';

/**
 * Reusable TOTP cryptographic infrastructure.
 *
 * Security note: Replay prevention (tracking used time steps), rate limiting,
 * encrypted secret storage, recovery codes, and enrollment confirmation must be
 * enforced in the Phase 2 authentication module. Never log secrets or URIs.
 */
@Injectable()
export class TotpService implements TotpPort {
  generateSecret(accountName: string, issuer = DEFAULT_TOTP_ISSUER): TotpGenerationResult {
    const cleanAccount = accountName.trim();
    if (!cleanAccount) {
      throw new DomainValidationException('Account name is required to generate a TOTP secret.');
    }

    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer,
      label: cleanAccount,
      algorithm: 'SHA1',
      digits: DEFAULT_TOTP_DIGITS,
      period: DEFAULT_TOTP_PERIOD_SECONDS,
      secret,
    });

    return {
      secret: secret.base32,
      otpAuthUri: totp.toString(),
    };
  }

  verifyToken(secretBase32: string, token: string, window = 1): boolean {
    if (!secretBase32 || !token) {
      return false;
    }

    const normalizedToken = token.trim();
    if (!/^\d{6}$/.test(normalizedToken)) {
      return false;
    }

    if (!Number.isInteger(window) || window < 0 || window > MAX_TOTP_VERIFICATION_WINDOW) {
      throw new DomainValidationException(
        `TOTP verification window must be an integer between 0 and ${MAX_TOTP_VERIFICATION_WINDOW}.`,
      );
    }

    try {
      const secret = OTPAuth.Secret.fromBase32(secretBase32);
      const totp = new OTPAuth.TOTP({
        algorithm: 'SHA1',
        digits: DEFAULT_TOTP_DIGITS,
        period: DEFAULT_TOTP_PERIOD_SECONDS,
        secret,
      });

      const delta = totp.validate({ token: normalizedToken, window });
      return delta !== null;
    } catch {
      return false;
    }
  }
}
