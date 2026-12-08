import { ApplicationException } from './application.exception';

export class ConflictApplicationException extends ApplicationException {
  constructor(message = 'Resource state conflict', code = 'CONFLICT') {
    super(code, message);
  }
}
