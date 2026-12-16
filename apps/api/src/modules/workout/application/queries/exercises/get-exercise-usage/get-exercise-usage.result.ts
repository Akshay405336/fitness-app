import { type ExerciseUsagePackageDto } from '@fitness/contracts';

export interface GetExerciseUsageResult {
  exerciseId: string;
  packages: ExerciseUsagePackageDto[];
}
