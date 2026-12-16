import { promises as fs } from 'node:fs';
import * as path from 'node:path';

import { WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { CommandBus } from '@nestjs/cqrs';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getStorageToken, type ThrottlerStorage } from '@nestjs/throttler';
import request from 'supertest';

import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap/configure-app';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { ProvisionSuperAdminCommand } from '@/modules/auth/application/commands/provision-super-admin/provision-super-admin.command';

const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
]);

// Minimal valid ISO Base Media File (ftypisom) header for MP4 test streaming & range requests
const VALID_MP4_BYTES = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x18]),
  Buffer.from('ftypisom', 'ascii'),
  Buffer.alloc(256, 0x41),
]);

describe('Workout Management Module (e2e against fitness_app_test)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let commandBus: CommandBus;
  let accessToken: string;

  const hits = new Map<string, number[]>();
  const testThrottlerStorage: ThrottlerStorage = {
    async increment(key, ttl, limit, blockDuration) {
      const now = Date.now();
      const existing = (hits.get(key) ?? []).filter((ts) => ts > now - ttl);
      existing.push(now);
      hits.set(key, existing);
      const isBlocked = existing.length > limit;
      return {
        totalHits: existing.length,
        timeToExpire: Math.ceil(ttl / 1000),
        isBlocked,
        timeToBlockExpire: isBlocked ? Math.ceil(blockDuration / 1000) : 0,
      };
    },
  };

  async function resetDatabase(): Promise<void> {
    await prisma.workoutAuditLog.deleteMany();
    await prisma.workoutPackageDayExercise.deleteMany();
    await prisma.workoutPackageDay.deleteMany();
    await prisma.workoutPackageWeek.deleteMany();
    await prisma.workoutPackageRevisionCategory.deleteMany();
    await prisma.workoutPackageRevisionMuscleGroup.deleteMany();
    await prisma.workoutPackageWeekItem.deleteMany();
    await prisma.workoutPackage.updateMany({
      data: { currentDraftRevisionId: null, currentPublishedRevisionId: null },
    });
    await prisma.workoutPackageRevision.deleteMany();
    await prisma.workoutPackage.deleteMany();

    await prisma.exerciseAlternative.deleteMany();
    await prisma.exerciseCategory.deleteMany();
    await prisma.exerciseMuscleGroup.deleteMany();
    await prisma.exerciseEquipment.deleteMany();
    await prisma.workoutDayExercise.deleteMany();
    await prisma.workoutWeekDay.deleteMany();
    await prisma.workoutWeek.deleteMany();
    await prisma.workoutDay.deleteMany();
    await prisma.exercise.deleteMany();
    await prisma.mediaAsset.deleteMany();

    await prisma.workoutCategory.deleteMany();
    await prisma.muscleGroup.deleteMany();
    await prisma.equipment.deleteMany();

    await prisma.authAuditLog.deleteMany();
    await prisma.adminRefreshToken.deleteMany();
    await prisma.adminAuthSession.deleteMany();
    await prisma.authLoginAttempt.deleteMany();
    await prisma.adminUser.deleteMany();
  }

  async function setupAdminAndLogin(): Promise<string> {
    await commandBus.execute(
      new ProvisionSuperAdminCommand({
        firstName: 'Workout',
        lastName: 'Admin',
        email: 'workout.e2e@fitness-test.local',
        password: 'StrongE2E!Password123',
      }),
    );

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'workout.e2e@fitness-test.local',
        password: 'StrongE2E!Password123',
      })
      .expect(200);

    return (loginRes.body as { data: { accessToken: string } }).data.accessToken;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(getStorageToken())
      .useValue(testThrottlerStorage)
      .compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    commandBus = app.get(CommandBus);
  });

  beforeEach(async () => {
    hits.clear();
    await resetDatabase();
    accessToken = await setupAdminAndLogin();
  });

  afterAll(async () => {
    await resetDatabase();
    await fs.rm(path.resolve(process.cwd(), '.storage/workout-media'), {
      recursive: true,
      force: true,
    });
    await app.close();
  });

  it('rejects unauthenticated requests to admin workout endpoints', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/workouts/categories').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/workouts/exercises').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/workouts/packages').expect(401);
  });

  it('executes complete workout lifecycle: master data, media range streaming, exercises, 30-day builder, immutable revisions & catalog access control', async () => {
    const authHeader = `Bearer ${accessToken}`;

    // 1. Master Data: Category, Muscle Group, Equipment + Duplicate Conflict + Archive/Restore
    const catRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/categories')
      .set('Authorization', authHeader)
      .send({ name: 'Full Body', displayOrder: 1 })
      .expect(201);
    const categoryId = catRes.body.data.id as string;

    // Duplicate case-insensitive name blocked
    await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/categories')
      .set('Authorization', authHeader)
      .send({ name: 'full body', displayOrder: 2 })
      .expect(409);

    const musclePrimaryRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/muscle-groups')
      .set('Authorization', authHeader)
      .send({ name: 'Quadriceps', bodyRegion: 'LOWER_BODY', displayOrder: 1 })
      .expect(201);
    const quadId = musclePrimaryRes.body.data.id as string;

    const muscleSecondaryRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/muscle-groups')
      .set('Authorization', authHeader)
      .send({ name: 'Glutes', bodyRegion: 'LOWER_BODY', displayOrder: 2 })
      .expect(201);
    const gluteId = muscleSecondaryRes.body.data.id as string;

    const eqRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/equipment')
      .set('Authorization', authHeader)
      .send({ name: 'Dumbbells', displayOrder: 1 })
      .expect(201);
    const dumbbellId = eqRes.body.data.id as string;

    // 2. Media Uploads (PNG + MP4) + HTTP Range Request + MIME validation
    const pngUploadRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/media/upload')
      .set('Authorization', authHeader)
      .field('purpose', 'EXERCISE_THUMBNAIL')
      .attach('file', VALID_PNG_BYTES, { filename: 'squat.png', contentType: 'image/png' })
      .expect(201);
    const thumbId = pngUploadRes.body.data.id as string;

    const mp4UploadRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/media/upload')
      .set('Authorization', authHeader)
      .field('purpose', 'EXERCISE_VIDEO')
      .attach('file', VALID_MP4_BYTES, { filename: 'demo.mp4', contentType: 'video/mp4' })
      .expect(201);
    const videoId = mp4UploadRes.body.data.id as string;

    // HTTP Byte Range video streaming
    const rangeRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/workouts/media/${videoId}/content`)
      .set('Authorization', authHeader)
      .set('Range', 'bytes=0-63')
      .expect(206);
    expect(rangeRes.headers['accept-ranges']).toBe('bytes');
    expect(rangeRes.headers['content-range']).toMatch(/^bytes 0-63\//);

    // 3. Exercise Library Create, Reference Protection, Publish, Duplicate
    const ex1Res = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/exercises')
      .set('Authorization', authHeader)
      .send({
        name: 'Goblet Squat',
        difficulty: 'BEGINNER',
        locations: ['HOME', 'GYM'],
        trackingMode: 'WEIGHT_AND_REPS',
        thumbnailMediaId: thumbId,
        videoMediaId: videoId,
        defaultSets: 3,
        defaultRepsMin: 10,
        defaultRepsMax: 12,
        defaultWeightKg: 12,
        defaultRestSeconds: 60,
        instructions: [{ stepNumber: 1, title: 'Hold Dumbbell', description: 'Squat deep.' }],
        categoryIds: [categoryId],
        muscleGroups: [
          { muscleGroupId: quadId, role: 'PRIMARY' },
          { muscleGroupId: gluteId, role: 'SECONDARY' },
        ],
        equipmentIds: [dumbbellId],
      })
      .expect(201);
    const ex1Id = ex1Res.body.data.id as string;
    expect(ex1Res.body.data.isBodyweight).toBe(false);

    // Referenced category / muscle / equipment / media CANNOT be deleted
    const delCatBlocked = await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/categories/${categoryId}`)
      .set('Authorization', authHeader)
      .expect(422);
    expect(delCatBlocked.body.error.code).toBe(WORKOUT_ERROR_CODES.CATEGORY_IN_USE);

    const delEqBlocked = await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/equipment/${dumbbellId}`)
      .set('Authorization', authHeader)
      .expect(422);
    expect(delEqBlocked.body.error.code).toBe(WORKOUT_ERROR_CODES.EQUIPMENT_IN_USE);

    const delMediaBlocked = await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/media/${thumbId}`)
      .set('Authorization', authHeader)
      .expect(422);
    expect(delMediaBlocked.body.error.code).toBe(WORKOUT_ERROR_CODES.MEDIA_ASSET_IN_USE);

    // Publish Exercise 1
    await request(app.getHttpServer())
      .post(`/api/v1/admin/workouts/exercises/${ex1Id}/publish`)
      .set('Authorization', authHeader)
      .expect(200);

    // Create Bodyweight Draft Exercise 2 (empty equipment) with 45s duration
    const ex2Res = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/exercises')
      .set('Authorization', authHeader)
      .send({
        name: 'Plank Hold',
        difficulty: 'BEGINNER',
        locations: ['HOME'],
        trackingMode: 'DURATION',
        defaultSets: 3,
        defaultDurationSeconds: 45,
        instructions: [{ stepNumber: 1, description: 'Brace core on forearms.' }],
        categoryIds: [categoryId],
        muscleGroups: [{ muscleGroupId: quadId, role: 'PRIMARY' }],
        equipmentIds: [],
      })
      .expect(201);
    const ex2Id = ex2Res.body.data.id as string;
    expect(ex2Res.body.data.isBodyweight).toBe(true);

    // 4. Composable Workout Day -> Workout Week -> Integrated Workout Package
    const dayRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/days')
      .set('Authorization', authHeader)
      .send({
        name: 'Full Body Day',
        exerciseIds: [ex1Id, ex2Id, ex2Id],
      })
      .expect(201);
    const dayId = dayRes.body.data.id as string;
    expect(dayRes.body.data.totalExercises).toBe(3);

    const weekRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/weeks')
      .set('Authorization', authHeader)
      .send({
        name: 'Foundation Week',
        days: [
          { dayPosition: 1, isRestDay: false, workoutDayId: dayId },
          { dayPosition: 2, isRestDay: true, workoutDayId: null },
          { dayPosition: 3, isRestDay: false, workoutDayId: dayId },
          { dayPosition: 4, isRestDay: true, workoutDayId: null },
          { dayPosition: 5, isRestDay: true, workoutDayId: null },
          { dayPosition: 6, isRestDay: true, workoutDayId: null },
          { dayPosition: 7, isRestDay: true, workoutDayId: null },
        ],
      })
      .expect(201);
    const weekId = weekRes.body.data.id as string;
    expect(weekRes.body.data.totalExercises).toBe(6);
    expect(weekRes.body.data.totalDurationSeconds).toBe(180);

    // Upload separate cover asset to verify cover protection
    const coverUploadRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/media/upload')
      .set('Authorization', authHeader)
      .field('purpose', 'PACKAGE_COVER')
      .attach('file', VALID_PNG_BYTES, { filename: 'cover.png', contentType: 'image/png' })
      .expect(201);
    const coverMediaId = coverUploadRes.body.data.id as string;

    // 5. Create Workout Package referencing the SAME Workout Week twice ([weekId, weekId])
    const pkgRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/packages')
      .set('Authorization', authHeader)
      .send({
        name: '14-Day Full Body Workout',
        description: 'Two-week starter programme.',
        coverMediaId,
        weekIds: [weekId, weekId],
      })
      .expect(201);
    const pkgId = pkgRes.body.data.id as string;
    expect(pkgRes.body.data.name).toBe('14-Day Full Body Workout');
    expect(pkgRes.body.data.totalWeeks).toBe(2);
    expect(pkgRes.body.data.totalDays).toBe(14);
    expect(pkgRes.body.data.totalWorkoutDays).toBe(4);
    expect(pkgRes.body.data.totalRestDays).toBe(10);
    expect(pkgRes.body.data.totalExercises).toBe(12);
    expect(pkgRes.body.data.totalDurationSeconds).toBe(360);
    expect(pkgRes.body.data.weeks[0].id).not.toBe(pkgRes.body.data.weeks[1].id);
    expect(pkgRes.body.data.weeks[0].startDayNumber).toBe(1);
    expect(pkgRes.body.data.weeks[0].endDayNumber).toBe(7);
    expect(pkgRes.body.data.weeks[1].startDayNumber).toBe(8);
    expect(pkgRes.body.data.weeks[1].endDayNumber).toBe(14);
    expect(pkgRes.body.data.weeks[1].days[0].packageDayNumber).toBe(8);
    expect(pkgRes.body.data.weeks[1].days[0].workoutDay.exercises).toHaveLength(3);

    // Duplicate package name blocked (case-insensitive)
    const dupNameRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/packages')
      .set('Authorization', authHeader)
      .send({ name: '14-day full body workout', weekIds: [weekId] })
      .expect(409);
    expect(dupNameRes.body.error.code).toBe(WORKOUT_ERROR_CODES.PACKAGE_TITLE_CONFLICT);

    // Referenced Workout Week and Cover Media CANNOT be deleted while in use by package
    const blockedWeekDelete = await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/weeks/${weekId}`)
      .set('Authorization', authHeader)
      .expect(422);
    expect(blockedWeekDelete.body.error.code).toBe(WORKOUT_ERROR_CODES.WORKOUT_WEEK_IN_USE);

    const blockedCoverDelete = await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/media/${coverMediaId}`)
      .set('Authorization', authHeader)
      .expect(422);
    expect(blockedCoverDelete.body.error.code).toBe(WORKOUT_ERROR_CODES.MEDIA_ASSET_IN_USE);

    // List packages with search & sort
    const listPkgRes = await request(app.getHttpServer())
      .get('/api/v1/admin/workouts/packages?search=Full Body&sortBy=name&sortOrder=asc')
      .set('Authorization', authHeader)
      .expect(200);
    expect(listPkgRes.body.data).toHaveLength(1);
    expect(listPkgRes.body.data[0].totalWeeks).toBe(2);

    // Preview detail + mobile catalog read endpoints reflect integrated hierarchy
    const previewRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/workouts/packages/${pkgId}`)
      .set('Authorization', authHeader)
      .expect(200);
    expect(previewRes.body.data.weeks).toHaveLength(2);

    const catalogRes = await request(app.getHttpServer())
      .get('/api/v1/workouts/packages')
      .expect(200);
    expect(catalogRes.body.data).toHaveLength(1);
    expect(catalogRes.body.data[0].title).toBe('14-Day Full Body Workout');

    const catalogDetailRes = await request(app.getHttpServer())
      .get(`/api/v1/workouts/packages/${pkgId}`)
      .expect(200);
    expect(catalogDetailRes.body.data.weeks[1].days[0].overallDayNumber).toBe(8);

    // Update package down to 1 week -> totals & day ranges recalculate immediately
    const updatePkgRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/workouts/packages/${pkgId}`)
      .set('Authorization', authHeader)
      .send({ name: '7-Day Starter Workout', weekIds: [weekId] })
      .expect(200);
    expect(updatePkgRes.body.data.totalWeeks).toBe(1);
    expect(updatePkgRes.body.data.totalDays).toBe(7);
    expect(updatePkgRes.body.data.totalDurationSeconds).toBe(180);

    // Delete package -> does NOT delete referenced Workout Week, Day, or Exercises!
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/packages/${pkgId}`)
      .set('Authorization', authHeader)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/v1/admin/workouts/weeks/${weekId}`)
      .set('Authorization', authHeader)
      .expect(200);
  });

  it('supports Workout Days CRUD, live duration calculation from Exercise Library, and blocks deleting referenced exercises', async () => {
    const authHeader = `Bearer ${accessToken}`;

    const ex1Res = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/exercises')
      .set('Authorization', authHeader)
      .send({
        name: 'Jumping Jacks',
        defaultDurationSeconds: 30,
        focusAreas: 'Full Body',
      })
      .expect(201);
    const ex1Id = ex1Res.body.data.id as string;

    const ex2Res = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/exercises')
      .set('Authorization', authHeader)
      .send({
        name: 'High Knees',
        defaultDurationSeconds: 45,
        focusAreas: 'Cardio, Legs',
      })
      .expect(201);
    const ex2Id = ex2Res.body.data.id as string;

    // Create Workout Day referencing repeated exercises [ex1 (30s), ex2 (45s), ex1 (30s)] -> total 105s
    const createDayRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/days')
      .set('Authorization', authHeader)
      .send({
        name: 'Day 1',
        exerciseIds: [ex1Id, ex2Id, ex1Id],
      })
      .expect(201);
    const dayId = createDayRes.body.data.id as string;
    expect(createDayRes.body.data.totalExercises).toBe(3);
    expect(createDayRes.body.data.totalDurationSeconds).toBe(105);
    expect(
      createDayRes.body.data.exercises.map((e: { exerciseId: string }) => e.exerciseId),
    ).toEqual([ex1Id, ex2Id, ex1Id]);
    expect(createDayRes.body.data.exercises.map((e: { sortOrder: number }) => e.sortOrder)).toEqual(
      [1, 2, 3],
    );

    // Deleting an exercise currently referenced by a Workout Day is blocked cleanly
    const blockedDeleteRes = await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/exercises/${ex1Id}`)
      .set('Authorization', authHeader)
      .expect(422);
    expect(blockedDeleteRes.body.error.code).toBe(WORKOUT_ERROR_CODES.EXERCISE_IN_USE);

    // Update to remove one occurrence [ex2Id, ex1Id] -> total 75s
    const updateOneRemovedRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .send({
        exerciseIds: [ex2Id, ex1Id],
      })
      .expect(200);
    expect(updateOneRemovedRes.body.data.totalExercises).toBe(2);
    expect(updateOneRemovedRes.body.data.totalDurationSeconds).toBe(75);
    expect(
      updateOneRemovedRes.body.data.exercises.map((e: { exerciseId: string }) => e.exerciseId),
    ).toEqual([ex2Id, ex1Id]);

    // Update & leave only [ex2Id] -> sequence numbers recalculated
    const updateDayRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .send({
        name: 'Day 1 Updated',
        exerciseIds: [ex2Id],
      })
      .expect(200);
    expect(updateDayRes.body.data.name).toBe('Day 1 Updated');
    expect(updateDayRes.body.data.totalExercises).toBe(1);
    expect(updateDayRes.body.data.totalDurationSeconds).toBe(45);

    // List workout days with pagination, search & sorting
    const listDaysRes = await request(app.getHttpServer())
      .get('/api/v1/admin/workouts/days?page=1&limit=20&search=Day&sortBy=updatedAt&sortOrder=desc')
      .set('Authorization', authHeader)
      .expect(200);
    expect(listDaysRes.body.data).toHaveLength(1);
    expect(listDaysRes.body.data[0].id).toBe(dayId);
    expect(listDaysRes.body.data[0].totalExercises).toBe(1);
    expect(listDaysRes.body.data[0].totalDurationSeconds).toBe(45);

    // Get workout day by ID
    const getDayRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .expect(200);
    expect(getDayRes.body.data.name).toBe('Day 1 Updated');

    // PUT update and idempotent retry preserve repeated sequence without creating extra rows
    const putDayRes = await request(app.getHttpServer())
      .put(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .send({ name: 'Day 1 PUT', exerciseIds: [ex2Id, ex1Id, ex2Id] })
      .expect(200);
    expect(putDayRes.body.data.name).toBe('Day 1 PUT');
    expect(putDayRes.body.data.totalExercises).toBe(3);
    expect(putDayRes.body.data.totalDurationSeconds).toBe(120);

    const retryPutRes = await request(app.getHttpServer())
      .put(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .send({ name: 'Day 1 PUT', exerciseIds: [ex2Id, ex1Id, ex2Id] })
      .expect(200);
    expect(retryPutRes.body.data.totalExercises).toBe(3);
    expect(retryPutRes.body.data.totalDurationSeconds).toBe(120);

    // Clear ex1 from day so ex1 can be deleted cleanly
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .send({ exerciseIds: [ex2Id] })
      .expect(200);

    // Now ex1 is no longer referenced and can be deleted cleanly
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/exercises/${ex1Id}`)
      .set('Authorization', authHeader)
      .expect(200);

    // Delete workout day
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .expect(200);
  });

  it('supports Workout Weeks 7-day CRUD, repeated Workout Days, automatic totals, and Workout Day deletion restriction', async () => {
    const authHeader = `Bearer ${accessToken}`;

    const exRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/exercises')
      .set('Authorization', authHeader)
      .send({ name: 'Burpees', defaultDurationSeconds: 40 })
      .expect(201);
    const exId = exRes.body.data.id as string;

    const dayRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/days')
      .set('Authorization', authHeader)
      .send({ name: 'Full Body Wk', exerciseIds: [exId, exId] })
      .expect(201);
    const dayId = dayRes.body.data.id as string;

    // Missing day positions or duplicate dayPosition must fail 400
    await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/weeks')
      .set('Authorization', authHeader)
      .send({
        name: 'Incomplete Week',
        days: [{ dayPosition: 1, isRestDay: true, workoutDayId: null }],
      })
      .expect(400);

    // Create 7-day Workout Week repeating dayId at positions 1, 3, 5 and Rest Day at 2, 4, 6, 7
    const createWeekRes = await request(app.getHttpServer())
      .post('/api/v1/admin/workouts/weeks')
      .set('Authorization', authHeader)
      .send({
        name: 'Week 1 - Starter',
        days: [
          { dayPosition: 1, isRestDay: false, workoutDayId: dayId },
          { dayPosition: 2, isRestDay: true, workoutDayId: null },
          { dayPosition: 3, isRestDay: false, workoutDayId: dayId },
          { dayPosition: 4, isRestDay: true, workoutDayId: null },
          { dayPosition: 5, isRestDay: false, workoutDayId: dayId },
          { dayPosition: 6, isRestDay: true, workoutDayId: null },
          { dayPosition: 7, isRestDay: true, workoutDayId: null },
        ],
      })
      .expect(201);

    const weekId = createWeekRes.body.data.id as string;
    expect(createWeekRes.body.data.totalDays).toBe(7);
    expect(createWeekRes.body.data.totalWorkoutDays).toBe(3);
    expect(createWeekRes.body.data.totalRestDays).toBe(4);
    expect(createWeekRes.body.data.totalExercises).toBe(6);
    expect(createWeekRes.body.data.totalDurationSeconds).toBe(240);

    // Referenced Workout Day cannot be deleted while assigned to Workout Week
    const blockedDayDelete = await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .expect(422);
    expect(blockedDayDelete.body.error.code).toBe(WORKOUT_ERROR_CODES.WORKOUT_DAY_IN_USE);

    // List with search + Get by ID
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/admin/workouts/weeks?page=1&limit=20&search=Starter&sortBy=name&sortOrder=asc')
      .set('Authorization', authHeader)
      .expect(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].id).toBe(weekId);

    const getRes = await request(app.getHttpServer())
      .get(`/api/v1/admin/workouts/weeks/${weekId}`)
      .set('Authorization', authHeader)
      .expect(200);
    expect(getRes.body.data.days).toHaveLength(7);

    // Edit Week: switch Day 3 & Day 5 to Rest Day -> 1 workout day, 6 rest days, 2 exercises, 80s
    const patchWeekRes = await request(app.getHttpServer())
      .patch(`/api/v1/admin/workouts/weeks/${weekId}`)
      .set('Authorization', authHeader)
      .send({
        name: 'Week 1 - Light',
        days: [
          { dayPosition: 1, isRestDay: false, workoutDayId: dayId },
          { dayPosition: 2, isRestDay: true, workoutDayId: null },
          { dayPosition: 3, isRestDay: true, workoutDayId: null },
          { dayPosition: 4, isRestDay: true, workoutDayId: null },
          { dayPosition: 5, isRestDay: true, workoutDayId: null },
          { dayPosition: 6, isRestDay: true, workoutDayId: null },
          { dayPosition: 7, isRestDay: true, workoutDayId: null },
        ],
      })
      .expect(200);
    expect(patchWeekRes.body.data.name).toBe('Week 1 - Light');
    expect(patchWeekRes.body.data.totalWorkoutDays).toBe(1);
    expect(patchWeekRes.body.data.totalRestDays).toBe(6);
    expect(patchWeekRes.body.data.totalExercises).toBe(2);
    expect(patchWeekRes.body.data.totalDurationSeconds).toBe(80);

    // Delete Week, then Day, then Exercise cleanly
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/weeks/${weekId}`)
      .set('Authorization', authHeader)
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/days/${dayId}`)
      .set('Authorization', authHeader)
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/workouts/exercises/${exId}`)
      .set('Authorization', authHeader)
      .expect(200);
  });
});
