import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { ValueObject } from '@/common/domain/value-object';

interface PasswordHashProps extends Record<string, unknown> {
  value: string;
}

export class PasswordHashVo extends ValueObject<PasswordHashProps> {
  private constructor(props: PasswordHashProps) {
    super(props);
  }

  static create(hash: string): PasswordHashVo {
    if (!hash || !hash.startsWith('$argon2id$')) {
      throw new DomainValidationException('Password hash must use Argon2id format.');
    }
    return new PasswordHashVo({ value: hash });
  }

  get value(): string {
    return this.props.value;
  }
}
