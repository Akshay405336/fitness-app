import { Inject, Injectable } from '@nestjs/common';

import {
  type TransactionContext,
  type TransactionPort,
} from '@/common/application/ports/transaction.port';
import { type Prisma } from '@/generated/prisma/client';

import { PrismaService } from './prisma.service';

export type PrismaTransactionClient = Prisma.TransactionClient;

export function unwrapPrismaTransaction(
  tx: TransactionContext,
  fallback: PrismaService,
): PrismaTransactionClient | PrismaService {
  const candidate = tx as unknown;
  if (candidate && typeof candidate === 'object') {
    return candidate as PrismaTransactionClient;
  }
  return fallback;
}

@Injectable()
export class TransactionService implements TransactionPort {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async runInTransaction<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(async (prismaTx) => {
      return work(prismaTx as unknown as TransactionContext);
    });
  }
}
