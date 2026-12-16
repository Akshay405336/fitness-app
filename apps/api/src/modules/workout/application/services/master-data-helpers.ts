import { BusinessRuleException } from '@/common/application/exceptions/business-rule.exception';
import { ConflictApplicationException } from '@/common/application/exceptions/conflict.exception';
import { type DomainTransactionContext } from '@/common/domain/transaction-context';
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

export interface MasterDataUniquenessRepo {
  existsByNameCaseInsensitive(
    name: string,
    excludeId?: string,
    tx?: DomainTransactionContext,
  ): Promise<boolean>;
  existsBySlug(slug: string, excludeId?: string, tx?: DomainTransactionContext): Promise<boolean>;
}

export async function assertUniqueMasterDataNameAndSlug(params: {
  repo: MasterDataUniquenessRepo;
  name: string;
  slugInput?: string;
  excludeId?: string;
  nameConflictCode: string;
  slugConflictCode: string;
  entityLabel: string;
  tx?: DomainTransactionContext;
}): Promise<{ trimmedName: string; slug: string }> {
  const trimmedName = params.name.trim();
  const slug = params.slugInput
    ? SlugVo.fromRaw(params.slugInput, 'slug').value
    : SlugVo.generateFromText(trimmedName).value;

  const [nameTaken, slugTaken] = await Promise.all([
    params.repo.existsByNameCaseInsensitive(trimmedName, params.excludeId, params.tx),
    params.repo.existsBySlug(slug, params.excludeId, params.tx),
  ]);

  if (nameTaken) {
    throw new ConflictApplicationException(
      `${params.entityLabel} with name "${trimmedName}" already exists.`,
      params.nameConflictCode,
    );
  }
  if (slugTaken) {
    throw new ConflictApplicationException(
      `${params.entityLabel} with slug "${slug}" already exists.`,
      params.slugConflictCode,
    );
  }

  return { trimmedName, slug };
}

export function assertCanDeleteReferencedMasterData(
  isReferenced: boolean,
  entityLabel: string,
  errorCode: string,
): void {
  if (isReferenced) {
    throw new BusinessRuleException(
      `Cannot delete ${entityLabel} because it is still referenced by exercises or workout packages. Archive it instead.`,
      errorCode,
    );
  }
}

export interface AuditActorContext {
  adminUserId: string;
  requestId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}
