import {
  createWorkoutPackageRequestSchema,
  listCatalogPackagesQuerySchema,
  listWorkoutPackagesQuerySchema,
  updateWorkoutPackageRequestSchema,
  workoutPackageIdParamsSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class WorkoutPackageIdParamsDto extends createZodDto(workoutPackageIdParamsSchema) {}

export class CreateWorkoutPackageRequestDto extends createZodDto(
  createWorkoutPackageRequestSchema,
) {}

export class UpdateWorkoutPackageRequestDto extends createZodDto(
  updateWorkoutPackageRequestSchema,
) {}

export class ListWorkoutPackagesQueryDto extends createZodDto(listWorkoutPackagesQuerySchema) {}

export class ListCatalogPackagesQueryDto extends createZodDto(listCatalogPackagesQuerySchema) {}
