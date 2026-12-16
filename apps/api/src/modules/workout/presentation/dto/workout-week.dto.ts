import {
  createWorkoutWeekRequestSchema,
  listWorkoutWeeksQuerySchema,
  updateWorkoutWeekRequestSchema,
  workoutWeekIdParamsSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class WorkoutWeekIdParamsDto extends createZodDto(workoutWeekIdParamsSchema) {}

export class CreateWorkoutWeekRequestDto extends createZodDto(createWorkoutWeekRequestSchema) {}

export class UpdateWorkoutWeekRequestDto extends createZodDto(updateWorkoutWeekRequestSchema) {}

export class ListWorkoutWeeksQueryDto extends createZodDto(listWorkoutWeeksQuerySchema) {}
