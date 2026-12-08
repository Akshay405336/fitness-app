import { Global, Module } from '@nestjs/common';

import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { SmtpMailProvider } from './providers/smtp-mail.provider';

@Global()
@Module({
  providers: [
    SmtpMailProvider,
    {
      provide: INJECTION_TOKENS.MAIL_PORT,
      useExisting: SmtpMailProvider,
    },
  ],
  exports: [SmtpMailProvider, INJECTION_TOKENS.MAIL_PORT],
})
export class MailModule {}
