import { randomUUID } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { unwrapPrismaTransaction } from '@/common/infrastructure/database/transaction.service';
import { type Prisma } from '@/generated/prisma/client';
import {
  type NutritionAuditLogEntry,
  type NutritionAuditLogPort,
} from '@/modules/nutrition/application/ports/nutrition-audit-log.port';

@Injectable()
export class PrismaNutritionAuditLogAdapter implements NutritionAuditLogPort {
  private readonly logger = new Logger(PrismaNutritionAuditLogAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(entry: NutritionAuditLogEntry, tx?: DomainTransactionContext): Promise<void> {
    const db = tx ? unwrapPrismaTransaction(tx, this.prisma) : this.prisma;

    await db.nutritionAuditLog.create({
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
      'Nutrition audit event recorded',
    );
  }
}
