import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

export class AuthDomainValidationException extends DomainValidationException {
  constructor(message: string, code = 'VALIDATION_ERROR') {
    super(message, undefined, code);
  }
}
