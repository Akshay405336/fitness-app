import { ERROR_CODES } from '@fitness/contracts';

import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import { ForbiddenOperationException } from '@/common/application/exceptions/forbidden-operation.exception';
import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { mapExceptionToHttp } from '@/common/presentation/filters/exception-http.mapper';

describe('Global exception HTTP mapping', () => {
  it('maps domain and application exceptions to standard HTTP status codes', () => {
    expect(mapExceptionToHttp(new DomainValidationException('Invalid input')).statusCode).toBe(400);
    expect(mapExceptionToHttp(new ForbiddenOperationException()).statusCode).toBe(403);
    expect(mapExceptionToHttp(new ResourceNotFoundException()).statusCode).toBe(404);
    expect(mapExceptionToHttp(new ConflictApplicationException()).statusCode).toBe(409);
    expect(mapExceptionToHttp(new BusinessRuleException('Rule violated')).statusCode).toBe(422);
    expect(mapExceptionToHttp(new DependencyUnavailableException()).statusCode).toBe(503);
  });

  it('masks unknown internal exceptions without leaking internal details', () => {
    const mapped = mapExceptionToHttp(new Error('SELECT * FROM secret_table FAILED'));

    expect(mapped.statusCode).toBe(500);
    expect(mapped.code).toBe(ERROR_CODES.INTERNAL_SERVER_ERROR);
    expect(mapped.isInternalError).toBe(true);
    expect(mapped.message).not.toContain('secret_table');
  });
});
