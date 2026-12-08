import { Global, Module } from '@nestjs/common';

import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { Argon2PasswordHasherService } from './argon2-password-hasher.service';
import { EncryptionService } from './encryption.service';
import { SecureTokenGeneratorService } from './secure-token-generator.service';

@Global()
@Module({
  providers: [
    Argon2PasswordHasherService,
    EncryptionService,
    SecureTokenGeneratorService,
    {
      provide: INJECTION_TOKENS.PASSWORD_HASHER,
      useExisting: Argon2PasswordHasherService,
    },
    {
      provide: INJECTION_TOKENS.ENCRYPTION_SERVICE,
      useExisting: EncryptionService,
    },
    {
      provide: INJECTION_TOKENS.ID_GENERATOR,
      useExisting: SecureTokenGeneratorService,
    },
  ],
  exports: [
    Argon2PasswordHasherService,
    EncryptionService,
    SecureTokenGeneratorService,
    INJECTION_TOKENS.PASSWORD_HASHER,
    INJECTION_TOKENS.ENCRYPTION_SERVICE,
    INJECTION_TOKENS.ID_GENERATOR,
  ],
})
export class CryptoModule {}
