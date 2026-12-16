import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  createPaginatedResult,
  normalizePagination,
  resolveAllowedSortField,
  resolveSortDirection,
} from '@/common/application/pagination/pagination.utils';
import { toEquipmentDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  EQUIPMENT_REPOSITORY,
  type EquipmentRepository,
} from '@/modules/workout/domain/repositories/equipment.repository';

import { ListEquipmentQuery } from './list-equipment.query';
import { type ListEquipmentResult } from './list-equipment.result';

const ALLOWED_SORTS = ['displayOrder', 'name', 'createdAt', 'updatedAt'] as const;

@QueryHandler(ListEquipmentQuery)
export class ListEquipmentHandler implements IQueryHandler<
  ListEquipmentQuery,
  ListEquipmentResult
> {
  constructor(
    @Inject(EQUIPMENT_REPOSITORY)
    private readonly equipmentRepo: EquipmentRepository,
  ) {}

  async execute(query: ListEquipmentQuery): Promise<ListEquipmentResult> {
    const { page, limit } = normalizePagination(query.input.page, query.input.limit);
    const sortBy = resolveAllowedSortField(query.input.sortBy, ALLOWED_SORTS, 'displayOrder');
    const sortOrder = resolveSortDirection(query.input.sortOrder ?? 'asc');

    const { items, total } = await this.equipmentRepo.list({
      page,
      limit,
      search: query.input.search,
      status: query.input.status,
      sortBy,
      sortOrder,
    });

    return createPaginatedResult(items.map(toEquipmentDto), page, limit, total);
  }
}
