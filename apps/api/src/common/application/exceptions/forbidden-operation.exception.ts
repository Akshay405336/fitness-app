import { ApplicationException } from './application.exception';

export class ForbiddenOperationException extends ApplicationException {
  constructor(message = 'Operation is not permitted', code = 'FORBIDDEN') {
    super(code, message);
  }
}
