import { randomUUID } from 'node:crypto';

import { Inject, Injectable, type NestMiddleware } from '@nestjs/common';
import { type NextFunction, type Request, type Response } from 'express';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

export const REQUEST_ID_HEADER = 'x-request-id';
export const CORRELATION_ID_HEADER = 'x-correlation-id';

function extractHeaderString(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (Array.isArray(value) && value.length > 0) {
    const first = value[0]?.trim();
    return first && first.length > 0 ? first : undefined;
  }
  return undefined;
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  constructor(
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext: RequestContextPort,
  ) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = extractHeaderString(req.headers[REQUEST_ID_HEADER]) ?? `req_${randomUUID()}`;
    const correlationId = extractHeaderString(req.headers[CORRELATION_ID_HEADER]) ?? requestId;

    req.headers[REQUEST_ID_HEADER] = requestId;
    req.headers[CORRELATION_ID_HEADER] = correlationId;

    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Correlation-Id', correlationId);

    this.requestContext.run({ requestId, correlationId }, () => {
      next();
    });
  }
}
