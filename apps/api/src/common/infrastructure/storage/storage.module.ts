import { Global, Module } from '@nestjs/common';

import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { S3StorageProvider } from './providers/s3-storage.provider';
import { StorageKeyGenerator } from './storage-key.generator';

@Global()
@Module({
  providers: [
    S3StorageProvider,
    StorageKeyGenerator,
    {
      provide: INJECTION_TOKENS.STORAGE_PORT,
      useExisting: S3StorageProvider,
    },
  ],
  exports: [S3StorageProvider, StorageKeyGenerator, INJECTION_TOKENS.STORAGE_PORT],
})
export class StorageModule {}
