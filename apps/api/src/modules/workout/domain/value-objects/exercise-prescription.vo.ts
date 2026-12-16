import { WORKOUT_ERROR_CODES } from '@fitness/contracts';

import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import { ExerciseTrackingMode } from '../enums/workout.enums';

export interface PrescriptionValues {
  sets: number | null;
  repsMin: number | null;
  repsMax: number | null;
  targetWeightKg: number | null;
  durationSeconds: number | null;
  distanceMeters: number | null;
  restSeconds: number | null;
  tempo: string | null;
}

export function validateNumericBounds(p: PrescriptionValues): void {
  if (p.sets !== null && (p.sets < 1 || p.sets > 100)) {
    throw new DomainValidationException('Sets must be between 1 and 100.', [
      { field: 'sets', message: 'Invalid sets value.' },
    ]);
  }
  if (p.repsMin !== null && (p.repsMin < 1 || p.repsMin > 500)) {
    throw new DomainValidationException('Minimum reps must be between 1 and 500.', [
      { field: 'repsMin', message: 'Invalid repsMin value.' },
    ]);
  }
  if (p.repsMax !== null && (p.repsMax < 1 || p.repsMax > 500)) {
    throw new DomainValidationException('Maximum reps must be between 1 and 500.', [
      { field: 'repsMax', message: 'Invalid repsMax value.' },
    ]);
  }
  if (p.repsMin !== null && p.repsMax !== null && p.repsMax < p.repsMin) {
    throw new DomainValidationException('Maximum reps must be >= minimum reps.', [
      { field: 'repsMax', message: 'repsMax cannot be less than repsMin.' },
    ]);
  }
  if (p.targetWeightKg !== null && (p.targetWeightKg < 0 || p.targetWeightKg > 2000)) {
    throw new DomainValidationException('Target weight must be between 0 and 2000 kg.', [
      { field: 'targetWeightKg', message: 'Invalid targetWeightKg value.' },
    ]);
  }
  if (p.durationSeconds !== null && (p.durationSeconds < 1 || p.durationSeconds > 86400)) {
    throw new DomainValidationException('Duration must be between 1 and 86400 seconds.', [
      { field: 'durationSeconds', message: 'Invalid durationSeconds value.' },
    ]);
  }
  if (p.distanceMeters !== null && (p.distanceMeters < 1 || p.distanceMeters > 200000)) {
    throw new DomainValidationException('Distance must be between 1 and 200000 meters.', [
      { field: 'distanceMeters', message: 'Invalid distanceMeters value.' },
    ]);
  }
  if (p.restSeconds !== null && (p.restSeconds < 0 || p.restSeconds > 3600)) {
    throw new DomainValidationException('Rest duration must be between 0 and 3600 seconds.', [
      { field: 'restSeconds', message: 'Invalid restSeconds value.' },
    ]);
  }
}

export function validateAssignmentPrescription(
  trackingMode: ExerciseTrackingMode,
  p: PrescriptionValues,
): void {
  validateNumericBounds(p);

  switch (trackingMode) {
    case ExerciseTrackingMode.REPS:
      if (p.sets === null || (p.repsMin === null && p.repsMax === null)) {
        throw new DomainValidationException(
          'REPS tracking mode requires sets and reps to be specified.',
          [
            {
              field: 'sets',
              message: 'Sets and reps are required for REPS exercises.',
              code: WORKOUT_ERROR_CODES.INVALID_EXERCISE_TRACKING_CONFIG,
            },
          ],
        );
      }
      break;

    case ExerciseTrackingMode.WEIGHT_AND_REPS:
      if (
        p.sets === null ||
        (p.repsMin === null && p.repsMax === null) ||
        p.targetWeightKg === null
      ) {
        throw new DomainValidationException(
          'WEIGHT_AND_REPS tracking mode requires sets, reps, and targetWeightKg.',
          [
            {
              field: 'targetWeightKg',
              message: 'Sets, reps, and targetWeightKg are required for WEIGHT_AND_REPS exercises.',
              code: WORKOUT_ERROR_CODES.INVALID_EXERCISE_TRACKING_CONFIG,
            },
          ],
        );
      }
      break;

    case ExerciseTrackingMode.DURATION:
      if (p.durationSeconds === null) {
        throw new DomainValidationException('DURATION tracking mode requires durationSeconds.', [
          {
            field: 'durationSeconds',
            message: 'durationSeconds is required for DURATION exercises.',
            code: WORKOUT_ERROR_CODES.INVALID_EXERCISE_TRACKING_CONFIG,
          },
        ]);
      }
      break;

    case ExerciseTrackingMode.DISTANCE:
      if (p.distanceMeters === null) {
        throw new DomainValidationException('DISTANCE tracking mode requires distanceMeters.', [
          {
            field: 'distanceMeters',
            message: 'distanceMeters is required for DISTANCE exercises.',
            code: WORKOUT_ERROR_CODES.INVALID_EXERCISE_TRACKING_CONFIG,
          },
        ]);
      }
      break;

    case ExerciseTrackingMode.DISTANCE_AND_DURATION:
      if (p.distanceMeters === null || p.durationSeconds === null) {
        throw new DomainValidationException(
          'DISTANCE_AND_DURATION tracking mode requires distanceMeters and durationSeconds.',
          [
            {
              field: 'distanceMeters',
              message:
                'distanceMeters and durationSeconds are required for DISTANCE_AND_DURATION exercises.',
              code: WORKOUT_ERROR_CODES.INVALID_EXERCISE_TRACKING_CONFIG,
            },
          ],
        );
      }
      break;
  }
}
