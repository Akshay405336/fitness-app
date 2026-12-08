import { Global, Injectable, Logger, Module } from '@nestjs/common';

import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { type HttpMethod, type HttpRequestOptions, type HttpResponse } from './http-client.types';

const IDEMPOTENT_METHODS: ReadonlySet<HttpMethod> = new Set(['GET', 'HEAD', 'OPTIONS']);
const DEFAULT_TIMEOUT_MS = 10000;

@Injectable()
export class HttpClientService {
  private readonly logger = new Logger(HttpClientService.name);

  async request<T>(url: string, options: HttpRequestOptions = {}): Promise<HttpResponse<T>> {
    const method: HttpMethod = options.method ?? 'GET';
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const isIdempotent = IDEMPOTENT_METHODS.has(method);
    const maxRetries = isIdempotent ? (options.maxRetries ?? 2) : 0;

    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const onParentAbort = () => controller.abort();
      options.signal?.addEventListener('abort', onParentAbort, { once: true });

      try {
        const headers: Record<string, string> = {
          ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(options.headers ?? {}),
        };

        const response = await fetch(url, {
          method,
          headers,
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        options.signal?.removeEventListener('abort', onParentAbort);

        if (response.status >= 500 && attempt < maxRetries) {
          this.logger.warn(
            { method, url: this.sanitizeUrl(url), status: response.status, attempt: attempt + 1 },
            'Retrying idempotent external HTTP request after upstream 5xx response',
          );
          await this.backoff(attempt);
          continue;
        }

        if (!response.ok) {
          throw new DependencyUnavailableException(
            `External service request failed with status ${response.status}.`,
          );
        }

        const contentType = response.headers.get('content-type') ?? '';
        const data = contentType.includes('application/json')
          ? ((await response.json()) as T)
          : ((await response.text()) as unknown as T);

        return {
          status: response.status,
          headers: response.headers,
          data,
        };
      } catch (error) {
        clearTimeout(timeoutId);
        options.signal?.removeEventListener('abort', onParentAbort);
        lastError = error;

        if (options.signal?.aborted) {
          throw new DependencyUnavailableException('External HTTP request was cancelled.');
        }

        if (error instanceof DependencyUnavailableException) {
          throw error;
        }

        if (attempt < maxRetries) {
          this.logger.warn(
            { method, url: this.sanitizeUrl(url), attempt: attempt + 1 },
            'Retrying idempotent external HTTP request after network failure',
          );
          await this.backoff(attempt);
          continue;
        }
      }
    }

    const message =
      lastError instanceof Error && lastError.name === 'AbortError'
        ? `External HTTP request timed out after ${timeoutMs}ms.`
        : 'External HTTP request failed.';

    this.logger.error({ method, url: this.sanitizeUrl(url) }, message);
    throw new DependencyUnavailableException(message);
  }

  private sanitizeUrl(rawUrl: string): string {
    try {
      const parsed = new URL(rawUrl);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return '[invalid-url]';
    }
  }

  private async backoff(attempt: number): Promise<void> {
    const delayMs = Math.min(1000, 150 * 2 ** attempt);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
}

@Global()
@Module({
  providers: [
    HttpClientService,
    {
      provide: INJECTION_TOKENS.HTTP_CLIENT,
      useExisting: HttpClientService,
    },
  ],
  exports: [HttpClientService, INJECTION_TOKENS.HTTP_CLIENT],
})
export class HttpClientModule {}
