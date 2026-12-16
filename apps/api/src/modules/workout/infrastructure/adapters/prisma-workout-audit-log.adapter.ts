import { randomUUID } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type Prisma } from '@/generated/prisma/client';
import {
  type WorkoutAuditLogEntry,
  type WorkoutAuditLogPort,
} from '@/modules/workout/application/ports/workout-audit-log.port';

@Injectable()
export class PrismaWorkoutAuditLogAdapter implements WorkoutAuditLogPort {
  private readonly logger = new Logger(PrismaWorkoutAuditLogAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(entry: WorkoutAuditLogEntry, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;

    await db.workoutAuditLog.create({
      data: {
        id: randomUUID(),
        adminUserId: entry.adminUserId ?? null,
        entityType: entry.entityType,
        entityId: entry.entityId,
        action: entry.action,
        requestId: entry.requestId ?? null,
        ipAddress: entry.ipAddress ?? null,
        userAgent: entry.userAgent ?? null,
        metadata: (entry.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });

    this.logger.log(
      {
        entityType: entry.entityType,
        entityId: entry.entityId,
        action: entry.action,
        adminUserId: entry.adminUserId ?? null,
        requestId: entry.requestId ?? null,
      },
      'Workout audit event recorded',
    );
  }
}
