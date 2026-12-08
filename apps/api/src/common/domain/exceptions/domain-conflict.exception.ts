import { DomainException } from './domain.exception';

export class DomainConflictException extends DomainException {
  constructor(message: string, code = 'CONFLICT') {
    super(code, message);
  }
}
