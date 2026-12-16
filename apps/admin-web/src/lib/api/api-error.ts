import { type ApiErrorResponse, ERROR_CODES, type ValidationErrorDetail } from '@fitness/contracts';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly requestId?: string;
  public readonly details?: ValidationErrorDetail[];
  public readonly isNetworkError: boolean;

  constructor(params: {
    message: string;
    statusCode: number;
    code: string;
    requestId?: string;
    details?: ValidationErrorDetail[];
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.requestId = params.requestId;
    this.details = params.details;
    this.isNetworkError = params.isNetworkError ?? false;
    Object.setPrototypeOf(this, ApiClientError.prototype);
  }
}

export function isApiErrorResponse(payload: unknown): payload is ApiErrorResponse {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'success' in payload &&
    (payload as { success: unknown }).success === false &&
    'error' in payload &&
    typeof (payload as { error: unknown }).error === 'object'
  );
}

export function parseApiError(
  statusCode: number,
  payload: unknown,
  headerRequestId?: string | null,
): ApiClientError {
  if (isApiErrorResponse(payload)) {
    return new ApiClientError({
      message: payload.error.message,
      statusCode,
      code: payload.error.code,
      requestId: payload.requestId || headerRequestId || undefined,
      details: payload.error.details,
    });
  }

  return new ApiClientError({
    message: `Request failed with status ${statusCode}`,
    statusCode,
    code: statusCode === 503 ? ERROR_CODES.SERVICE_UNAVAILABLE : ERROR_CODES.INTERNAL_SERVER_ERROR,
    requestId: headerRequestId || undefined,
  });
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
