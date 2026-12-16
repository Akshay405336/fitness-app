import { MAX_IMAGE_UPLOAD_BYTES, WORKOUT_ERROR_CODES } from '@fitness/contracts';

import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { ExerciseEntity } from '@/modules/workout/domain/entities/exercise.entity';
import { WorkoutDayEntity } from '@/modules/workout/domain/entities/workout-day.entity';
import { WorkoutPackageEntity } from '@/modules/workout/domain/entities/workout-package.entity';
import { WorkoutWeekEntity } from '@/modules/workout/domain/entities/workout-week.entity';
import {
  ContentPublishStatus,
  ExerciseTrackingMode,
  MediaAssetPurpose,
  MuscleGroupRole,
  WorkoutDifficulty,
  WorkoutLocation,
} from '@/modules/workout/domain/enums/workout.enums';
import { validateUploadedMediaFile } from '@/modules/workout/domain/services/media-validation.domain-service';
import { CodeVo } from '@/modules/workout/domain/value-objects/code.vo';
import { validateAssignmentPrescription } from '@/modules/workout/domain/value-objects/exercise-prescription.vo';
import { SlugVo } from '@/modules/workout/domain/value-objects/slug.vo';

describe('Workout Domain Unit Tests', () => {
  const now = new Date('2026-12-08T10:00:00.000Z');
  const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

  describe('SlugVo & CodeVo', () => {
    it('normalizes slugs and rejects malformed values', () => {
      expect(SlugVo.generateFromText('30-Day Full Body!').value).toBe('30-day-full-body');
      expect(SlugVo.fromRaw('  Upper_Test  '.replace('_', '-')).value).toBe('upper-test');
      expect(() => SlugVo.fromRaw('Invalid Slug!')).toThrow(DomainValidationException);
    });

    it('normalizes uppercase codes cleanly', () => {
      expect(CodeVo.fromRaw('ex-squat_01').value).toBe('EX-SQUAT_01');
      expect(CodeVo.generate('EX', 'Push Up').value.startsWith('EX-PUSH-UP-')).toBe(true);
      expect(() => CodeVo.fromRaw('bad code!')).toThrow(DomainValidationException);
    });
  });

  describe('ExerciseEntity & Prescriptions', () => {
    const baseInput = () => ({
      id: uuid(1),
      exerciseCode: 'EX-SQUAT-1',
      name: 'Bodyweight Squat',
      slug: 'bodyweight-squat',
      shortDescription: 'Lower body staple',
      description: null,
      difficulty: WorkoutDifficulty.BEGINNER,
      locations: [WorkoutLocation.HOME, WorkoutLocation.GYM],
      trackingMode: ExerciseTrackingMode.REPS,
      instructions: [{ stepNumber: 1, description: 'Stand shoulder-width apart.' }],
      safetyNotes: null,
      thumbnailMediaId: null,
      thumbnailMedia: null,
      videoMediaId: null,
      videoMedia: null,
      defaultSets: 3,
      defaultRepsMin: 10,
      defaultRepsMax: 15,
      defaultWeightKg: null,
      defaultDurationSeconds: null,
      defaultDistanceMeters: null,
      defaultRestSeconds: 60,
      defaultTempo: null,
      categories: [{ id: uuid(10), name: 'Strength', slug: 'strength' }],
      muscleGroups: [
        {
          id: uuid(20),
          name: 'Quadriceps',
          slug: 'quadriceps',
          bodyRegion: 'LOWER_BODY',
          role: MuscleGroupRole.PRIMARY,
        },
      ],
      equipment: [],
      alternatives: [],
      createdAt: now,
      updatedAt: now,
    });

    it('treats empty equipment collection as bodyweight and enforces invariants', () => {
      const entity = ExerciseEntity.create(baseInput());
      expect(entity.isBodyweight).toBe(true);
      expect(entity.props.status).toBe(ContentPublishStatus.DRAFT);

      // Overlap between primary & secondary muscles must throw
      expect(() =>
        ExerciseEntity.create({
          ...baseInput(),
          muscleGroups: [
            {
              id: uuid(20),
              name: 'Quadriceps',
              slug: 'quadriceps',
              bodyRegion: 'LOWER_BODY',
              role: MuscleGroupRole.PRIMARY,
            },
            {
              id: uuid(20),
              name: 'Quadriceps',
              slug: 'quadriceps',
              bodyRegion: 'LOWER_BODY',
              role: MuscleGroupRole.SECONDARY,
            },
          ],
        }),
      ).toThrow(DomainValidationException);

      // Self-reference alternative must throw
      expect(() =>
        ExerciseEntity.create({
          ...baseInput(),
          alternatives: [
            {
              id: uuid(1),
              exerciseCode: 'EX-SQUAT-1',
              name: 'Bodyweight Squat',
              slug: 'bodyweight-squat',
              difficulty: WorkoutDifficulty.BEGINNER,
              trackingMode: ExerciseTrackingMode.REPS,
              status: ContentPublishStatus.PUBLISHED,
              displayOrder: 1,
              note: null,
            },
          ],
        }),
      ).toThrow(DomainValidationException);
    });

    it('validates assignment prescriptions according to tracking mode', () => {
      expect(() =>
        validateAssignmentPrescription(ExerciseTrackingMode.REPS, {
          sets: 3,
          repsMin: 10,
          repsMax: 12,
          targetWeightKg: null,
          durationSeconds: null,
          distanceMeters: null,
          restSeconds: 60,
          tempo: null,
        }),
      ).not.toThrow();

      expect(() =>
        validateAssignmentPrescription(ExerciseTrackingMode.WEIGHT_AND_REPS, {
          sets: 3,
          repsMin: 8,
          repsMax: 10,
          targetWeightKg: null, // missing weight
          durationSeconds: null,
          distanceMeters: null,
          restSeconds: 90,
          tempo: null,
        }),
      ).toThrow(DomainValidationException);

      expect(() =>
        validateAssignmentPrescription(ExerciseTrackingMode.DISTANCE_AND_DURATION, {
          sets: null,
          repsMin: null,
          repsMax: null,
          targetWeightKg: null,
          durationSeconds: 1200,
          distanceMeters: 5000,
          restSeconds: null,
          tempo: null,
        }),
      ).not.toThrow();

      expect(() =>
        validateAssignmentPrescription(ExerciseTrackingMode.REPS, {
          sets: 3,
          repsMin: 15,
          repsMax: 10,
          targetWeightKg: null,
          durationSeconds: null,
          distanceMeters: null,
          restSeconds: 60,
          tempo: null,
        }),
      ).toThrow(DomainValidationException);
    });
  });

  describe('Media Magic Byte & Limit Validation', () => {
    it('accepts valid PNG headers and rejects spoofed MIME types or oversized buffers', () => {
      const validPng = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      ]);

      const ok = validateUploadedMediaFile({
        buffer: validPng,
        declaredMimeType: 'image/png',
        originalFileName: 'squat.png',
        purpose: MediaAssetPurpose.EXERCISE_THUMBNAIL,
      });
      expect(ok.extension).toBe('.png');

      // Spoofed JPEG content claiming PNG
      const spoofed = Buffer.from([
        0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
      ]);
      expect(() =>
        validateUploadedMediaFile({
          buffer: spoofed,
          declaredMimeType: 'image/png',
          originalFileName: 'fake.png',
          purpose: MediaAssetPurpose.EXERCISE_THUMBNAIL,
        }),
      ).toThrow(DomainValidationException);

      // Oversized image > 5 MB
      const bigPng = Buffer.alloc(MAX_IMAGE_UPLOAD_BYTES + 10);
      validPng.copy(bigPng);
      expect(() =>
        validateUploadedMediaFile({
          buffer: bigPng,
          declaredMimeType: 'image/png',
          originalFileName: 'huge.png',
          purpose: MediaAssetPurpose.EXERCISE_THUMBNAIL,
        }),
      ).toThrow(DomainValidationException);
    });
  });

  describe('WorkoutPackageEntity hierarchy & summary computation', () => {
    it('computes totals across repeated Workout Weeks while preserving occurrence IDs and order', () => {
      const ex1 = ExerciseEntity.create({
        id: uuid(901),
        exerciseCode: 'EX-JACKS',
        name: 'Jumping Jacks',
        slug: 'jumping-jacks',
        shortDescription: null,
        description: null,
        difficulty: WorkoutDifficulty.BEGINNER,
        locations: [WorkoutLocation.HOME],
        trackingMode: ExerciseTrackingMode.DURATION,
        instructions: [],
        safetyNotes: null,
        thumbnailMediaId: null,
        thumbnailMedia: null,
        videoMediaId: null,
        videoMedia: null,
        defaultSets: null,
        defaultRepsMin: null,
        defaultRepsMax: null,
        defaultWeightKg: null,
        defaultDurationSeconds: 30,
        defaultDistanceMeters: null,
        defaultRestSeconds: null,
        defaultTempo: null,
        categories: [],
        muscleGroups: [],
        equipment: [],
        alternatives: [],
        createdAt: now,
        updatedAt: now,
      });

      const day1 = WorkoutDayEntity.create({
        id: uuid(910),
        name: 'Day 1 Cardio',
        createdByAdminId: null,
        updatedByAdminId: null,
        exercises: [
          { id: uuid(911), exerciseId: ex1.id, sortOrder: 1, exercise: ex1 },
          { id: uuid(912), exerciseId: ex1.id, sortOrder: 2, exercise: ex1 },
        ],
        createdAt: now,
        updatedAt: now,
      });

      const week = WorkoutWeekEntity.create({
        id: uuid(920),
        name: 'Foundation Week',
        createdByAdminId: null,
        updatedByAdminId: null,
        days: [
          {
            id: uuid(921),
            dayPosition: 1,
            isRestDay: false,
            workoutDayId: day1.id,
            workoutDay: day1,
          },
          { id: uuid(922), dayPosition: 2, isRestDay: true, workoutDayId: null, workoutDay: null },
          {
            id: uuid(923),
            dayPosition: 3,
            isRestDay: false,
            workoutDayId: day1.id,
            workoutDay: day1,
          },
          { id: uuid(924), dayPosition: 4, isRestDay: true, workoutDayId: null, workoutDay: null },
          { id: uuid(925), dayPosition: 5, isRestDay: true, workoutDayId: null, workoutDay: null },
          { id: uuid(926), dayPosition: 6, isRestDay: true, workoutDayId: null, workoutDay: null },
          { id: uuid(927), dayPosition: 7, isRestDay: true, workoutDayId: null, workoutDay: null },
        ],
        createdAt: now,
        updatedAt: now,
      });

      const pkg = WorkoutPackageEntity.create({
        id: uuid(930),
        packageCode: 'PKG-FULL-BODY',
        slug: 'full-body',
        name: '  Full Body Workout  ',
        description: '4-week starter program',
        coverMediaId: null,
        coverMedia: null,
        weekItems: [
          { id: uuid(931), sortOrder: 5, workoutWeekId: week.id, workoutWeek: week },
          { id: uuid(932), sortOrder: 9, workoutWeekId: week.id, workoutWeek: week },
        ],
        createdByAdminId: null,
        updatedByAdminId: null,
        createdAt: now,
        updatedAt: now,
      });

      expect(pkg.props.name).toBe('Full Body Workout');
      expect(pkg.props.weekItems.map((w) => w.sortOrder)).toEqual([1, 2]);
      expect(pkg.totalWeeks).toBe(2);
      expect(pkg.totalDays).toBe(14);
      expect(pkg.totalWorkoutDays).toBe(4);
      expect(pkg.totalRestDays).toBe(10);
      expect(pkg.totalExercises).toBe(8);
      expect(pkg.totalDurationSeconds).toBe(240);

      expect(() =>
        pkg.update({
          name: '   ',
          updatedAt: now,
        }),
      ).toThrow(DomainValidationException);
    });
  });

  it('allows creating simplified exercises without master data relations', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    const entity = ExerciseEntity.create({
      id: uuid(90),
      exerciseCode: 'EX-JUMPING-JACKS',
      name: 'Jumping Jacks',
      slug: 'jumping-jacks',
      shortDescription: null,
      description: null,
      focusAreas: 'Full Body, Shoulders, Legs',
      howToPerform:
        'Stand with your feet together. Jump while spreading your legs and raising your arms overhead.',
      commonMistakes: 'Landing too hard, keeping knees stiff and incomplete arm movements.',
      difficulty: WorkoutDifficulty.BEGINNER,
      locations: [],
      trackingMode: ExerciseTrackingMode.DURATION,
      instructions: [],
      safetyNotes: null,
      thumbnailMediaId: null,
      thumbnailMedia: null,
      videoMediaId: null,
      videoMedia: null,
      defaultSets: null,
      defaultRepsMin: null,
      defaultRepsMax: null,
      defaultWeightKg: null,
      defaultDurationSeconds: 30,
      defaultDistanceMeters: null,
      defaultRestSeconds: null,
      defaultTempo: null,
      categories: [],
      muscleGroups: [],
      equipment: [],
      alternatives: [],
      createdAt: now,
      updatedAt: now,
    });

    expect(entity.props.name).toBe('Jumping Jacks');
    expect(entity.props.focusAreas).toBe('Full Body, Shoulders, Legs');
    expect(entity.props.defaultDurationSeconds).toBe(30);
    expect(entity.isBodyweight).toBe(true);
  });

  it('validates animated GIF uploads by magic bytes and extension', () => {
    const validGif89a = Buffer.concat([Buffer.from('GIF89a', 'ascii'), Buffer.alloc(16, 0x00)]);
    const validated = validateUploadedMediaFile({
      buffer: validGif89a,
      declaredMimeType: 'image/gif',
      originalFileName: 'jumping-jacks.gif',
      purpose: MediaAssetPurpose.EXERCISE_THUMBNAIL,
    });
    expect(validated.mimeType).toBe('image/gif');
    expect(validated.extension).toBe('.gif');

    expect(() =>
      validateUploadedMediaFile({
        buffer: Buffer.from('NOT-A-GIF-12345', 'ascii'),
        declaredMimeType: 'image/gif',
        originalFileName: 'spoofed.gif',
        purpose: MediaAssetPurpose.EXERCISE_THUMBNAIL,
      }),
    ).toThrow(DomainValidationException);
  });

  it('exposes expected workout error codes', () => {
    expect(WORKOUT_ERROR_CODES.CATEGORY_IN_USE).toBe('CATEGORY_IN_USE');
    expect(WORKOUT_ERROR_CODES.PACKAGE_VALIDATION_FAILED).toBe('PACKAGE_VALIDATION_FAILED');
    expect(WORKOUT_ERROR_CODES.WORKOUT_DAY_NAME_CONFLICT).toBe('WORKOUT_DAY_NAME_CONFLICT');
  });

  describe('WorkoutDayEntity invariants and duration calculation', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    const makeEx = (idNum: number, name: string, durationSeconds: number | null) =>
      ExerciseEntity.create({
        id: uuid(idNum),
        exerciseCode: `EX-${idNum}`,
        name,
        slug: `ex-${idNum}`,
        shortDescription: null,
        description: null,
        difficulty: WorkoutDifficulty.BEGINNER,
        locations: ['HOME'],
        trackingMode: ExerciseTrackingMode.DURATION,
        instructions: [],
        safetyNotes: null,
        thumbnailMediaId: null,
        thumbnailMedia: null,
        videoMediaId: null,
        videoMedia: null,
        defaultSets: null,
        defaultRepsMin: null,
        defaultRepsMax: null,
        defaultWeightKg: null,
        defaultDurationSeconds: durationSeconds,
        defaultDistanceMeters: null,
        defaultRestSeconds: null,
        defaultTempo: null,
        categories: [],
        muscleGroups: [],
        equipment: [],
        alternatives: [],
        createdAt: now,
        updatedAt: now,
      });

    it('computes total exercises and total duration across repeated Exercise Library occurrences', () => {
      const ex1 = makeEx(501, 'Jumping Jacks', 30);
      const ex2 = makeEx(502, 'Plank', 45);

      const day = WorkoutDayEntity.create({
        id: uuid(600),
        name: '  Day 1  ',
        createdByAdminId: null,
        updatedByAdminId: null,
        exercises: [
          { id: uuid(601), exerciseId: ex1.id, sortOrder: 99, exercise: ex1 },
          { id: uuid(602), exerciseId: ex2.id, sortOrder: 42, exercise: ex2 },
          { id: uuid(603), exerciseId: ex1.id, sortOrder: 77, exercise: ex1 },
        ],
        createdAt: now,
        updatedAt: now,
      });

      expect(day.props.name).toBe('Day 1');
      expect(day.totalExercises).toBe(3);
      expect(day.totalDurationSeconds).toBe(105);
      expect(day.props.exercises.map((e) => e.sortOrder)).toEqual([1, 2, 3]);
      expect(day.props.exercises.map((e) => e.exerciseId)).toEqual([ex1.id, ex2.id, ex1.id]);

      const removedFirst = day.update({
        exercises: day.props.exercises.slice(1),
        updatedAt: now,
      });
      expect(removedFirst.totalExercises).toBe(2);
      expect(removedFirst.totalDurationSeconds).toBe(75);
      expect(removedFirst.props.exercises.map((e) => e.sortOrder)).toEqual([1, 2]);
      expect(removedFirst.props.exercises.map((e) => e.exerciseId)).toEqual([ex2.id, ex1.id]);
    });
  });

  describe('WorkoutWeekEntity 7-day invariants and summary calculation', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    const makeEx = (idNum: number, name: string, durationSeconds: number) =>
      ExerciseEntity.create({
        id: uuid(idNum),
        exerciseCode: `EX-W-${idNum}`,
        name,
        slug: `ex-w-${idNum}`,
        shortDescription: null,
        description: null,
        difficulty: WorkoutDifficulty.BEGINNER,
        locations: ['HOME'],
        trackingMode: ExerciseTrackingMode.DURATION,
        instructions: [],
        safetyNotes: null,
        thumbnailMediaId: null,
        thumbnailMedia: null,
        videoMediaId: null,
        videoMedia: null,
        defaultSets: null,
        defaultRepsMin: null,
        defaultRepsMax: null,
        defaultWeightKg: null,
        defaultDurationSeconds: durationSeconds,
        defaultDistanceMeters: null,
        defaultRestSeconds: null,
        defaultTempo: null,
        categories: [],
        muscleGroups: [],
        equipment: [],
        alternatives: [],
        createdAt: now,
        updatedAt: now,
      });

    it('computes 7-day summary totals allowing repeated Workout Days while rejecting duplicate positions', () => {
      const ex1 = makeEx(701, 'Jumping Jacks', 30);
      const ex2 = makeEx(702, 'Plank', 45);
      const dayA = WorkoutDayEntity.create({
        id: uuid(710),
        name: 'Full Body A',
        createdByAdminId: null,
        updatedByAdminId: null,
        exercises: [
          { id: uuid(711), exerciseId: ex1.id, sortOrder: 1, exercise: ex1 },
          { id: uuid(712), exerciseId: ex2.id, sortOrder: 2, exercise: ex2 },
        ],
        createdAt: now,
        updatedAt: now,
      });

      const week = WorkoutWeekEntity.create({
        id: uuid(720),
        name: '  Week 1  ',
        createdByAdminId: null,
        updatedByAdminId: null,
        days: [
          {
            id: uuid(721),
            dayPosition: 1,
            isRestDay: false,
            workoutDayId: dayA.id,
            workoutDay: dayA,
          },
          { id: uuid(722), dayPosition: 2, isRestDay: true, workoutDayId: null, workoutDay: null },
          {
            id: uuid(723),
            dayPosition: 3,
            isRestDay: false,
            workoutDayId: dayA.id,
            workoutDay: dayA,
          },
          { id: uuid(724), dayPosition: 4, isRestDay: true, workoutDayId: null, workoutDay: null },
          {
            id: uuid(725),
            dayPosition: 5,
            isRestDay: false,
            workoutDayId: dayA.id,
            workoutDay: dayA,
          },
          { id: uuid(726), dayPosition: 6, isRestDay: true, workoutDayId: null, workoutDay: null },
          { id: uuid(727), dayPosition: 7, isRestDay: true, workoutDayId: null, workoutDay: null },
        ],
        createdAt: now,
        updatedAt: now,
      });

      expect(week.props.name).toBe('Week 1');
      expect(week.totalDays).toBe(7);
      expect(week.totalWorkoutDays).toBe(3);
      expect(week.totalRestDays).toBe(4);
      expect(week.totalExercises).toBe(6);
      expect(week.totalDurationSeconds).toBe(225);

      expect(() =>
        WorkoutWeekEntity.create({
          id: uuid(730),
          name: 'Invalid Duplicate Position',
          createdByAdminId: null,
          updatedByAdminId: null,
          days: [
            {
              id: uuid(731),
              dayPosition: 1,
              isRestDay: true,
              workoutDayId: null,
              workoutDay: null,
            },
            {
              id: uuid(732),
              dayPosition: 1,
              isRestDay: true,
              workoutDayId: null,
              workoutDay: null,
            },
            {
              id: uuid(733),
              dayPosition: 3,
              isRestDay: true,
              workoutDayId: null,
              workoutDay: null,
            },
            {
              id: uuid(734),
              dayPosition: 4,
              isRestDay: true,
              workoutDayId: null,
              workoutDay: null,
            },
            {
              id: uuid(735),
              dayPosition: 5,
              isRestDay: true,
              workoutDayId: null,
              workoutDay: null,
            },
            {
              id: uuid(736),
              dayPosition: 6,
              isRestDay: true,
              workoutDayId: null,
              workoutDay: null,
            },
            {
              id: uuid(737),
              dayPosition: 7,
              isRestDay: true,
              workoutDayId: null,
              workoutDay: null,
            },
          ],
          createdAt: now,
          updatedAt: now,
        }),
      ).toThrow(DomainValidationException);
    });
  });
});
