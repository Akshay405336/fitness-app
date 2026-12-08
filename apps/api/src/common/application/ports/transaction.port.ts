import { type DomainTransactionContext } from '@/common/domain/transaction-context';

export type TransactionContext = DomainTransactionContext;

export interface TransactionPort {
  runInTransaction<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}
