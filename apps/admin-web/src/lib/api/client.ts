import { AUTH_ERROR_CODES, ERROR_CODES } from '@fitness/contracts';

import { appConfig } from '@/config/app.config';

import { ApiClientError, parseApiError } from './api-error';
import { buildQueryString, type QueryParams } from './query-string';

export interface RequestOptions {
  params?: QueryParams;
  headers?: Record<string, string>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  unwrapEnvelope?: boolean;
  skipAuthRefresh?: boolean;
}

export interface HttpClientOptions {
  enableAuthRefresh?: boolean;
  refreshEndpoint?: string;
  onAuthFailure?: () => void;
}

const DEFAULT_TIMEOUT_MS = 10000;
const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD']);
const TERMINAL_SESSION_ERROR_CODES = new Set<string>([
  AUTH_ERROR_CODES.SESSION_REVOKED,
  AUTH_ERROR_CODES.SESSION_EXPIRED,
  AUTH_ERROR_CODES.TOKEN_REUSE_DETECTED,
  AUTH_ERROR_CODES.REFRESH_TOKEN_EXPIRED,
  AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,
]);

function mergeAbortSignals(first?: AbortSignal, second?: AbortSignal): AbortSignal | undefined {
  if (!first) return second;
  if (!second) return first;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (first.aborted || second.aborted) {
    controller.abort();
  } else {
    first.addEventListener('abort', abort, { once: true });
    second.addEventListener('abort', abort, { once: true });
  }
  return controller.signal;
}

let defaultAuthFailureHandler: (() => void) | null = null;

export function registerAuthFailureHandler(handler: (() => void) | null): void {
  defaultAuthFailureHandler = handler;
}

export function createHttpClient(baseUrl: string, clientOptions: HttpClientOptions = {}) {
  let inFlightRefresh: Promise<boolean> | null = null;

  async function refreshSessionSingleFlight(): Promise<boolean> {
    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    const refreshUrl = clientOptions.refreshEndpoint ?? '/api/auth/refresh';
    inFlightRefresh = (async () => {
      try {
        const res = await fetch(refreshUrl, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          credentials: 'same-origin',
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        inFlightRefresh = null;
      }
    })();

    return inFlightRefresh;
  }

  async function executeFetch<TResponse>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    options: RequestOptions,
    hasRetriedAfterRefresh: boolean,
  ): Promise<TResponse> {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const queryString = buildQueryString(options.params);
    const url = `${cleanBase}${cleanPath}${queryString}`;

    const timeoutController = new AbortController();
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);
    const signal = mergeAbortSignals(options.signal, timeoutController.signal);

    try {
      const response = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(options.headers ?? {}),
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal,
      });

      clearTimeout(timeoutId);
      const headerRequestId = response.headers.get('x-request-id');

      if (response.status === 204) {
        return undefined as TResponse;
      }

      const contentType = response.headers.get('content-type') ?? '';
      const payload = contentType.includes('application/json')
        ? ((await response.json()) as unknown)
        : await response.text();

      if (!response.ok) {
        const apiError = parseApiError(response.status, payload, headerRequestId);

        if (
          response.status === 401 &&
          clientOptions.enableAuthRefresh &&
          !options.skipAuthRefresh &&
          !hasRetriedAfterRefresh
        ) {
          if (TERMINAL_SESSION_ERROR_CODES.has(apiError.code)) {
            (clientOptions.onAuthFailure ?? defaultAuthFailureHandler)?.();
            throw apiError;
          }

          const refreshed = await refreshSessionSingleFlight();
          if (refreshed && IDEMPOTENT_METHODS.has(method)) {
            return executeFetch<TResponse>(method, path, options, true);
          }

          if (!refreshed) {
            (clientOptions.onAuthFailure ?? defaultAuthFailureHandler)?.();
          }
        }

        throw apiError;
      }

      if (
        options.unwrapEnvelope !== false &&
        typeof payload === 'object' &&
        payload !== null &&
        'success' in payload &&
        (payload as { success: unknown }).success === true &&
        'data' in payload &&
        !('meta' in payload)
      ) {
        return (payload as { data: TResponse }).data;
      }

      return payload as TResponse;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof ApiClientError) {
        throw error;
      }

      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiClientError({
          message: options.signal?.aborted
            ? 'Request was cancelled.'
            : `Request timed out after ${timeoutMs}ms.`,
          statusCode: 0,
          code: ERROR_CODES.SERVICE_UNAVAILABLE,
          isNetworkError: true,
        });
      }

      throw new ApiClientError({
        message: 'Unable to reach API server. Please verify network connectivity.',
        statusCode: 0,
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
        isNetworkError: true,
      });
    }
  }

  return {
    get: <T>(path: string, options?: Omit<RequestOptions, 'body'>) =>
      executeFetch<T>('GET', path, options ?? {}, false),
    post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body'>) =>
      executeFetch<T>('POST', path, { ...options, body }, false),
    put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body'>) =>
      executeFetch<T>('PUT', path, { ...options, body }, false),
    patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'body'>) =>
      executeFetch<T>('PATCH', path, { ...options, body }, false),
    delete: <T>(path: string, options?: Omit<RequestOptions, 'body'>) =>
      executeFetch<T>('DELETE', path, options ?? {}, false),
  };
}

export const apiClient = createHttpClient(appConfig.apiBaseUrl);

export const bffClient = createHttpClient('/api', {
  enableAuthRefresh: true,
  refreshEndpoint: '/api/auth/refresh',
});
