import { type ApiErrorResponse } from '@fitness/contracts';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  Inject,
  Logger,
  Optional,
} from '@nestjs/common';
import { type Request, type Response } from 'express';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { REQUEST_ID_HEADER } from '@/common/presentation/middleware/request-id.middleware';

import { mapExceptionToHttp } from './exception-http.mapper';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const mapped = mapExceptionToHttp(exception);
    const requestId =
      this.requestContext?.getRequestId() ??
      (typeof request.headers[REQUEST_ID_HEADER] === 'string'
        ? request.headers[REQUEST_ID_HEADER]
        : 'unknown');

    if (mapped.isInternalError) {
      this.logger.error(
        {
          requestId,
          method: request.method,
          path: request.url,
          err:
            exception instanceof Error
              ? { name: exception.name, message: exception.message, stack: exception.stack }
              : exception,
        },
        'Unhandled exception caught by GlobalExceptionFilter',
      );
    } else {
      this.logger.warn(
        {
          requestId,
          method: request.method,
          path: request.url,
          statusCode: mapped.statusCode,
          errorCode: mapped.code,
        },
        mapped.message,
      );
    }

    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: mapped.code,
        message: mapped.message,
        ...(mapped.details ? { details: mapped.details } : {}),
      },
      requestId,
      timestamp: new Date().toISOString(),
    };

    response.status(mapped.statusCode).json(body);
  }
}
