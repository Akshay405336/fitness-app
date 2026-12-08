import { ApplicationException } from './application.exception';

export class RateLimitApplicationException extends ApplicationException {
  public readonly retryAfterSeconds?: number;

  constructor(
    message = 'Too many requests. Please try again later.',
    code = 'RATE_LIMIT_EXCEEDED',
    retryAfterSeconds?: number,
  ) {
    super(code, message);
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
