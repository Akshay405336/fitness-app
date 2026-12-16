import { type DomainTransactionContext } from '@/common/domain/transaction-context';

export const NUTRITION_AUDIT_LOG_PORT = Symbol('NUTRITION_AUDIT_LOG_PORT');

export interface NutritionAuditLogEntry {
  adminUserId?: string | null;
  entityType: 'NUTRIENT' | 'FOOD';
  entityId: string;
  action: string;
  requestId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

export interface NutritionAuditLogPort {
  record(entry: NutritionAuditLogEntry, tx?: DomainTransactionContext): Promise<void>;
}
