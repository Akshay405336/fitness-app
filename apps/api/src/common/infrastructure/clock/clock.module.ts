import { Global, Module } from '@nestjs/common';

import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { SystemClockService } from './system-clock.service';

@Global()
@Module({
  providers: [
    SystemClockService,
    {
      provide: INJECTION_TOKENS.CLOCK,
      useExisting: SystemClockService,
    },
  ],
  exports: [SystemClockService, INJECTION_TOKENS.CLOCK],
})
export class ClockModule {}
