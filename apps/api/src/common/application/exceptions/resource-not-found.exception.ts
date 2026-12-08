import { ApplicationException } from './application.exception';

export class ResourceNotFoundException extends ApplicationException {
  constructor(message = 'Requested resource was not found', code = 'NOT_FOUND') {
    super(code, message);
  }
}
