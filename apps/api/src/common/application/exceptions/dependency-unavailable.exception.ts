import { ApplicationException } from './application.exception';

export class DependencyUnavailableException extends ApplicationException {
  constructor(
    message = 'Required external dependency is unavailable',
    code = 'SERVICE_UNAVAILABLE',
  ) {
    super(code, message);
  }
}
