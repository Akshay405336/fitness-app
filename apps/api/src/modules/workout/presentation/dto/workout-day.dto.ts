import {
  createWorkoutDayRequestSchema,
  listWorkoutDaysQuerySchema,
  updateWorkoutDayRequestSchema,
  workoutDayIdParamsSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class WorkoutDayIdParamsDto extends createZodDto(workoutDayIdParamsSchema) {}

export class CreateWorkoutDayRequestDto extends createZodDto(createWorkoutDayRequestSchema) {}

export class UpdateWorkoutDayRequestDto extends createZodDto(updateWorkoutDayRequestSchema) {}

export class ListWorkoutDaysQueryDto extends createZodDto(listWorkoutDaysQuerySchema) {}
