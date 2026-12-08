import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { ValueObject } from '@/common/domain/value-object';

interface EmailProps extends Record<string, unknown> {
  value: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class EmailVo extends ValueObject<EmailProps> {
  private constructor(props: EmailProps) {
    super(props);
  }

  static create(rawEmail: string): EmailVo {
    const normalized = rawEmail.trim().toLowerCase();
    if (!normalized || normalized.length > 255 || !EMAIL_REGEX.test(normalized)) {
      throw new DomainValidationException('Invalid email address format.', [
        { field: 'email', message: 'Invalid email address format.' },
      ]);
    }
    return new EmailVo({ value: normalized });
  }

  get value(): string {
    return this.props.value;
  }
}
