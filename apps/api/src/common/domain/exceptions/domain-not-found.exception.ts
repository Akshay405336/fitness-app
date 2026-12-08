import { DomainException } from './domain.exception';

export class DomainNotFoundException extends DomainException {
  constructor(message: string, code = 'NOT_FOUND') {
    super(code, message);
  }
}
