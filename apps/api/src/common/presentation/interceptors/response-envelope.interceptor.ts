import { type ApiResponse, type PaginatedResponse, type PaginationMeta } from '@fitness/contracts';
import {
  type CallHandler,
  type ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
  type NestInterceptor,
  Optional,
  StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Request, type Response } from 'express';
import { type Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { SKIP_RESPONSE_ENVELOPE_KEY } from '@/common/presentation/decorators/skip-response-envelope.decorator';
import { REQUEST_ID_HEADER } from '@/common/presentation/middleware/request-id.middleware';

interface PaginatedLike {
  items: unknown[];
  meta: PaginationMeta;
}

function isPaginatedLike(value: unknown): value is PaginatedLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'items' in value &&
    'meta' in value &&
    Array.isArray((value as PaginatedLike).items)
  );
}

function isAlreadyEnveloped(value: unknown): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    typeof (value as { success: unknown }).success === 'boolean'
  );
}

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  constructor(
    @Inject(Reflector)
    private readonly reflector: Reflector,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_RESPONSE_ENVELOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skip) {
      return next.handle();
    }

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    return next.handle().pipe(
      map((payload: unknown) => {
        if (
          response.statusCode === HttpStatus.NO_CONTENT ||
          payload === undefined ||
          payload instanceof StreamableFile ||
          Buffer.isBuffer(payload) ||
          isAlreadyEnveloped(payload)
        ) {
          return payload;
        }

        const requestId =
          this.requestContext?.getRequestId() ??
          (typeof request.headers[REQUEST_ID_HEADER] === 'string'
            ? request.headers[REQUEST_ID_HEADER]
            : 'unknown');
        const timestamp = new Date().toISOString();

        if (isPaginatedLike(payload)) {
          const paginated: PaginatedResponse<unknown> = {
            success: true,
            data: payload.items,
            meta: payload.meta,
            requestId,
            timestamp,
          };
          return paginated;
        }

        const wrapped: ApiResponse<unknown> = {
          success: true,
          data: payload,
          requestId,
          timestamp,
        };
        return wrapped;
      }),
    );
  }
}
