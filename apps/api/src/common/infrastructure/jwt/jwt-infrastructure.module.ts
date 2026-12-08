import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { JwtTokenService } from './jwt-token.service';

@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [
    JwtTokenService,
    {
      provide: INJECTION_TOKENS.TOKEN_SIGNER,
      useExisting: JwtTokenService,
    },
  ],
  exports: [JwtTokenService, INJECTION_TOKENS.TOKEN_SIGNER],
})
export class JwtInfrastructureModule {}
