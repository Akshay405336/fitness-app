import {
  createExerciseRequestSchema,
  exerciseIdParamsSchema,
  listExercisesQuerySchema,
  setExerciseAlternativesRequestSchema,
  updateExerciseRequestSchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class ExerciseIdParamsDto extends createZodDto(exerciseIdParamsSchema) {}

export class CreateExerciseRequestDto extends createZodDto(createExerciseRequestSchema) {}

export class UpdateExerciseRequestDto extends createZodDto(updateExerciseRequestSchema) {}

export class SetExerciseAlternativesRequestDto extends createZodDto(
  setExerciseAlternativesRequestSchema,
) {}

export class ListExercisesQueryDto extends createZodDto(listExercisesQuerySchema) {}
