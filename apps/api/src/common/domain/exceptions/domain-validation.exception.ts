import { type DomainErrorDetail, DomainException } from './domain.exception';

export class DomainValidationException extends DomainException {
  constructor(message: string, details?: DomainErrorDetail[], code = 'VALIDATION_ERROR') {
    super(code, message, details);
  }
}
