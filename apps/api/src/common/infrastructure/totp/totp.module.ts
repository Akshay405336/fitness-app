import { Global, Module } from '@nestjs/common';

import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { TotpService } from './totp.service';

@Global()
@Module({
  providers: [
    TotpService,
    {
      provide: INJECTION_TOKENS.TOTP_SERVICE,
      useExisting: TotpService,
    },
  ],
  exports: [TotpService, INJECTION_TOKENS.TOTP_SERVICE],
})
export class TotpModule {}
