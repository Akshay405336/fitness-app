import { createHash, timingSafeEqual } from 'node:crypto';

import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { ValueObject } from '@/common/domain/value-object';

interface TokenFingerprintProps extends Record<string, unknown> {
  value: string;
}

const SHA256_HEX_REGEX = /^[0-9a-f]{64}$/i;

export class TokenFingerprintVo extends ValueObject<TokenFingerprintProps> {
  private constructor(props: TokenFingerprintProps) {
    super(props);
  }

  static fromRawToken(rawToken: string): TokenFingerprintVo {
    if (!rawToken || rawToken.trim().length === 0) {
      throw new DomainValidationException('Token value cannot be empty.');
    }
    const digest = createHash('sha256').update(rawToken, 'utf8').digest('hex');
    return new TokenFingerprintVo({ value: digest });
  }

  static fromHash(hash: string): TokenFingerprintVo {
    if (!SHA256_HEX_REGEX.test(hash)) {
      throw new DomainValidationException('Invalid token fingerprint format.');
    }
    return new TokenFingerprintVo({ value: hash.toLowerCase() });
  }

  get value(): string {
    return this.props.value;
  }

  matches(other: TokenFingerprintVo): boolean {
    const a = Buffer.from(this.props.value, 'hex');
    const b = Buffer.from(other.props.value, 'hex');
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
