import {
  changeMasterStatusRequestSchema,
  createEquipmentRequestSchema,
  createMuscleGroupRequestSchema,
  createWorkoutCategoryRequestSchema,
  listEquipmentQuerySchema,
  listMuscleGroupsQuerySchema,
  listWorkoutCategoriesQuerySchema,
  updateEquipmentRequestSchema,
  updateMuscleGroupRequestSchema,
  updateWorkoutCategoryRequestSchema,
  workoutMasterIdParamsSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class WorkoutMasterIdParamsDto extends createZodDto(workoutMasterIdParamsSchema) {}

export class ChangeMasterStatusRequestDto extends createZodDto(changeMasterStatusRequestSchema) {}

export class CreateWorkoutCategoryRequestDto extends createZodDto(
  createWorkoutCategoryRequestSchema,
) {}

export class UpdateWorkoutCategoryRequestDto extends createZodDto(
  updateWorkoutCategoryRequestSchema,
) {}

export class ListWorkoutCategoriesQueryDto extends createZodDto(listWorkoutCategoriesQuerySchema) {}

export class CreateMuscleGroupRequestDto extends createZodDto(createMuscleGroupRequestSchema) {}

export class UpdateMuscleGroupRequestDto extends createZodDto(updateMuscleGroupRequestSchema) {}

export class ListMuscleGroupsQueryDto extends createZodDto(listMuscleGroupsQuerySchema) {}

export class CreateEquipmentRequestDto extends createZodDto(createEquipmentRequestSchema) {}

export class UpdateEquipmentRequestDto extends createZodDto(updateEquipmentRequestSchema) {}

export class ListEquipmentQueryDto extends createZodDto(listEquipmentQuerySchema) {}
