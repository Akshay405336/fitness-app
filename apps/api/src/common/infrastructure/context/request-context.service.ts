import { AsyncLocalStorage } from 'node:async_hooks';

import { Global, Injectable, Module } from '@nestjs/common';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { type RequestContextStore } from './request-context.types';

@Injectable()
export class RequestContextService implements RequestContextPort {
  private readonly storage = new AsyncLocalStorage<RequestContextStore>();

  run<T>(context: RequestContextStore, callback: () => T): T {
    return this.storage.run(context, callback);
  }

  getStore(): RequestContextStore | undefined {
    return this.storage.getStore();
  }

  getRequestId(): string | undefined {
    return this.storage.getStore()?.requestId;
  }

  getCorrelationId(): string | undefined {
    return this.storage.getStore()?.correlationId;
  }
}

@Global()
@Module({
  providers: [
    RequestContextService,
    {
      provide: INJECTION_TOKENS.REQUEST_CONTEXT,
      useExisting: RequestContextService,
    },
  ],
  exports: [RequestContextService, INJECTION_TOKENS.REQUEST_CONTEXT],
})
export class RequestContextModule {}
