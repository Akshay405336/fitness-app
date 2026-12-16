import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import { ResourceNotFoundException } from '@/common/application/exceptions/resource-not-found.exception';
import { toEquipmentDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  EQUIPMENT_REPOSITORY,
  type EquipmentRepository,
} from '@/modules/workout/domain/repositories/equipment.repository';

import { GetEquipmentQuery } from './get-equipment.query';
import { type GetEquipmentResult } from './get-equipment.result';

@QueryHandler(GetEquipmentQuery)
export class GetEquipmentHandler implements IQueryHandler<GetEquipmentQuery, GetEquipmentResult> {
  constructor(
    @Inject(EQUIPMENT_REPOSITORY)
    private readonly equipmentRepo: EquipmentRepository,
  ) {}

  async execute(query: GetEquipmentQuery): Promise<GetEquipmentResult> {
    const entity = await this.equipmentRepo.findById(query.id);
    if (!entity) {
      throw new ResourceNotFoundException('Equipment item not found.');
    }
    return toEquipmentDto(entity);
  }
}
