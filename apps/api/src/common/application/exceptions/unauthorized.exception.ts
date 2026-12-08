import { ApplicationException } from './application.exception';

export class UnauthorizedApplicationException extends ApplicationException {
  constructor(message = 'Authentication is required', code = 'AUTHENTICATION_REQUIRED') {
    super(code, message);
  }
}
