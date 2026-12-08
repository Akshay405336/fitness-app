import { ERROR_CODES, type ValidationErrorDetail } from '@fitness/contracts';
import { HttpException, HttpStatus } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { ZodValidationException } from 'nestjs-zod';

import { ApplicationException } from '@/common/application/exceptions/application.exception';
import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import { ForbiddenOperationException } from '@/common/application/exceptions/forbidden-operation.exception';
import { RateLimitApplicationException } from '@/common/application/exceptions/rate-limit.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { UnauthorizedApplicationException } from '@/common/application/exceptions/unauthorized.exception';
import { DomainException } from '@/common/domain/exceptions/domain.exception';
import { DomainConflictException } from '@/common/domain/exceptions/domain-conflict.exception';
import { DomainNotFoundException } from '@/common/domain/exceptions/domain-not-found.exception';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

export interface MappedHttpException {
  statusCode: number;
  code: string;
  message: string;
  details?: ValidationErrorDetail[];
  isInternalError: boolean;
}

interface ZodIssueLike {
  path?: Array<string | number>;
  message?: string;
  code?: string;
}

function extractZodDetails(zodError: unknown): ValidationErrorDetail[] | undefined {
  if (
    typeof zodError === 'object' &&
    zodError !== null &&
    'issues' in zodError &&
    Array.isArray((zodError as { issues: unknown }).issues)
  ) {
    const issues = (zodError as { issues: ZodIssueLike[] }).issues;
    return issues.map((issue) => ({
      field: issue.path && issue.path.length > 0 ? issue.path.join('.') : 'body',
      message: issue.message ?? 'Invalid value',
      ...(issue.code ? { code: issue.code } : {}),
    }));
  }
  return undefined;
}

function mapStatusToCode(statusCode: number): string {
  switch (statusCode) {
    case HttpStatus.BAD_REQUEST:
      return ERROR_CODES.VALIDATION_ERROR;
    case HttpStatus.UNAUTHORIZED:
      return ERROR_CODES.UNAUTHORIZED;
    case HttpStatus.FORBIDDEN:
      return ERROR_CODES.FORBIDDEN;
    case HttpStatus.NOT_FOUND:
      return ERROR_CODES.NOT_FOUND;
    case HttpStatus.CONFLICT:
      return ERROR_CODES.CONFLICT;
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return ERROR_CODES.UNPROCESSABLE_ENTITY;
    case HttpStatus.TOO_MANY_REQUESTS:
      return ERROR_CODES.RATE_LIMIT_EXCEEDED;
    case HttpStatus.SERVICE_UNAVAILABLE:
      return ERROR_CODES.SERVICE_UNAVAILABLE;
    default:
      return ERROR_CODES.INTERNAL_SERVER_ERROR;
  }
}

export function mapExceptionToHttp(exception: unknown): MappedHttpException {
  if (exception instanceof ZodValidationException) {
    const details = extractZodDetails(exception.getZodError());
    return {
      statusCode: HttpStatus.BAD_REQUEST,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: 'Request validation failed',
      ...(details && details.length > 0 ? { details } : {}),
      isInternalError: false,
    };
  }

  if (exception instanceof DomainValidationException) {
    return {
      statusCode: HttpStatus.BAD_REQUEST,
      code: exception.code,
      message: exception.message,
      ...(exception.details ? { details: exception.details } : {}),
      isInternalError: false,
    };
  }

  if (
    exception instanceof DomainConflictException ||
    exception instanceof ConflictApplicationException
  ) {
    return {
      statusCode: HttpStatus.CONFLICT,
      code: exception.code,
      message: exception.message,
      isInternalError: false,
    };
  }

  if (
    exception instanceof DomainNotFoundException ||
    exception instanceof ResourceNotFoundException
  ) {
    return {
      statusCode: HttpStatus.NOT_FOUND,
      code: exception.code,
      message: exception.message,
      isInternalError: false,
    };
  }

  if (exception instanceof BusinessRuleException) {
    return {
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      code: exception.code,
      message: exception.message,
      ...(exception.details ? { details: exception.details } : {}),
      isInternalError: false,
    };
  }

  if (exception instanceof ForbiddenOperationException) {
    return {
      statusCode: HttpStatus.FORBIDDEN,
      code: exception.code,
      message: exception.message,
      isInternalError: false,
    };
  }

  if (exception instanceof UnauthorizedApplicationException) {
    return {
      statusCode: HttpStatus.UNAUTHORIZED,
      code: exception.code,
      message: exception.message,
      isInternalError: false,
    };
  }

  if (exception instanceof RateLimitApplicationException) {
    return {
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      code: exception.code,
      message: exception.message,
      isInternalError: false,
    };
  }

  if (exception instanceof DependencyUnavailableException) {
    return {
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      code: exception.code,
      message: exception.message,
      isInternalError: false,
    };
  }

  if (exception instanceof DomainException || exception instanceof ApplicationException) {
    return {
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      code: exception.code,
      message: exception.message,
      ...(exception.details ? { details: exception.details } : {}),
      isInternalError: false,
    };
  }

  if (exception instanceof ThrottlerException) {
    return {
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      message: 'Too many requests. Please try again later.',
      isInternalError: false,
    };
  }

  if (exception instanceof HttpException) {
    const statusCode = exception.getStatus();
    const response = exception.getResponse();
    let message = exception.message;

    if (typeof response === 'object' && response !== null && 'message' in response) {
      const rawMessage = (response as { message: unknown }).message;
      if (typeof rawMessage === 'string') {
        message = rawMessage;
      } else if (Array.isArray(rawMessage) && rawMessage.length > 0) {
        message = String(rawMessage[0]);
      }
    }

    return {
      statusCode,
      code: mapStatusToCode(statusCode),
      message: statusCode >= 500 ? 'Internal server error' : message,
      isInternalError: statusCode >= 500,
    };
  }

  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    code: ERROR_CODES.INTERNAL_SERVER_ERROR,
    message: 'An unexpected internal server error occurred.',
    isInternalError: true,
  };
}
