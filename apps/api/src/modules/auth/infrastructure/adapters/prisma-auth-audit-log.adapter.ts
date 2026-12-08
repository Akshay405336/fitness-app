import { randomUUID } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import {
  type AuthAuditEventType as PrismaAuthAuditEventType,
  type AuthAuditOutcome as PrismaAuthAuditOutcome,
  type Prisma,
} from '@/generated/prisma/client';
import {
  type AuthAuditLogEntry,
  type AuthAuditLogPort,
} from '@/modules/auth/application/ports/auth-audit-log.port';

@Injectable()
export class PrismaAuthAuditLogAdapter implements AuthAuditLogPort {
  private readonly logger = new Logger(PrismaAuthAuditLogAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuthAuditLogEntry, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;

    await db.authAuditLog.create({
      data: {
        id: randomUUID(),
        adminUserId: entry.adminUserId ?? null,
        sessionId: entry.sessionId ?? null,
        eventType: entry.eventType as PrismaAuthAuditEventType,
        outcome: entry.outcome as PrismaAuthAuditOutcome,
        requestId: entry.requestId ?? null,
        ipAddress: entry.ipAddress ?? null,
        metadata: (entry.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });

    this.logger.log(
      {
        eventType: entry.eventType,
        outcome: entry.outcome,
        adminUserId: entry.adminUserId ?? null,
        sessionId: entry.sessionId ?? null,
        requestId: entry.requestId ?? null,
      },
      'Authentication audit event recorded',
    );
  }
}
