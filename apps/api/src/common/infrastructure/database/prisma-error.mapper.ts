import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';

interface PrismaKnownErrorShape {
  code: string;
  message: string;
  meta?: Record<string, unknown>;
}

function isPrismaKnownError(error: unknown): error is PrismaKnownErrorShape {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string' &&
    (error as { code: string }).code.startsWith('P')
  );
}

export function mapPrismaError(error: unknown, resourceName = 'Resource'): Error {
  if (!isPrismaKnownError(error)) {
    return error instanceof Error ? error : new Error('Unknown database error');
  }

  switch (error.code) {
    case 'P2002':
      return new ConflictApplicationException(`${resourceName} already exists.`);
    case 'P2025':
      return new ResourceNotFoundException(`${resourceName} was not found.`);
    case 'P2003':
    case 'P2014':
      return new BusinessRuleException(
        `${resourceName} operation violates relational integrity constraints.`,
      );
    case 'P1001':
    case 'P1002':
    case 'P1008':
    case 'P1017':
      return new DependencyUnavailableException('Database connection is currently unavailable.');
    default:
      return new DependencyUnavailableException('Database operation failed unexpectedly.');
  }
}
