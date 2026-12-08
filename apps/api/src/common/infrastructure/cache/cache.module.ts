import { Global, Module } from '@nestjs/common';

import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { RedisCacheProvider } from './providers/redis-cache.provider';

@Global()
@Module({
  providers: [
    RedisCacheProvider,
    {
      provide: INJECTION_TOKENS.CACHE_PORT,
      useExisting: RedisCacheProvider,
    },
  ],
  exports: [RedisCacheProvider, INJECTION_TOKENS.CACHE_PORT],
})
export class CacheModule {}
