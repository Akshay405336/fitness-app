import { type DomainTransactionContext } from '@/common/domain/transaction-context';

export const WORKOUT_AUDIT_LOG_PORT = Symbol('WORKOUT_AUDIT_LOG_PORT');

export interface WorkoutAuditLogEntry {
  adminUserId?: string | null;
  entityType:
    | 'WORKOUT_CATEGORY'
    | 'MUSCLE_GROUP'
    | 'EQUIPMENT'
    | 'MEDIA_ASSET'
    | 'EXERCISE'
    | 'WORKOUT_DAY'
    | 'WORKOUT_WEEK'
    | 'WORKOUT_PACKAGE';
  entityId: string;
  action: string;
  requestId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

export interface WorkoutAuditLogPort {
  record(entry: WorkoutAuditLogEntry, tx?: DomainTransactionContext): Promise<void>;
}
