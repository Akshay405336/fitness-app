import { Global, Module } from '@nestjs/common';

import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';

import { DatabaseHealthService } from './database-health.service';
import { PrismaService } from './prisma.service';
import { TransactionService } from './transaction.service';

@Global()
@Module({
  providers: [
    PrismaService,
    TransactionService,
    DatabaseHealthService,
    {
      provide: INJECTION_TOKENS.TRANSACTION_PORT,
      useExisting: TransactionService,
    },
  ],
  exports: [
    PrismaService,
    TransactionService,
    DatabaseHealthService,
    INJECTION_TOKENS.TRANSACTION_PORT,
  ],
})
export class DatabaseModule {}
