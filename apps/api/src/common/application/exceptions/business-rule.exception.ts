import { type ApplicationErrorDetail, ApplicationException } from './application.exception';

export class BusinessRuleException extends ApplicationException {
  constructor(message: string, code = 'UNPROCESSABLE_ENTITY', details?: ApplicationErrorDetail[]) {
    super(code, message, details);
  }
}
