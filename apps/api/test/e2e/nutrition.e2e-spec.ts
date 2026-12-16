import { NUTRITION_ERROR_CODES } from '@fitness/contracts';
import { CommandBus } from '@nestjs/cqrs';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getStorageToken, type ThrottlerStorage } from '@nestjs/throttler';
import request from 'supertest';

import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap/configure-app';
import { PrismaService } from '@/common/infrastructure/database/prisma.service';
import { ProvisionSuperAdminCommand } from '@/modules/auth/application/commands/provision-super-admin/provision-super-admin.command';

describe('Nutrition Management Module (e2e against fitness_app_test)', () => {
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

  async function resetNutritionDatabase(): Promise<void> {
    await prisma.nutritionAuditLog.deleteMany();
    await prisma.foodNutrientValue.deleteMany();
    await prisma.food.deleteMany();
    await prisma.nutrient.deleteMany();

    await prisma.authAuditLog.deleteMany();
    await prisma.adminRefreshToken.deleteMany();
    await prisma.adminAuthSession.deleteMany();
    await prisma.authLoginAttempt.deleteMany();
    await prisma.adminUser.deleteMany();
  }

  async function setupAdminAndLogin(): Promise<string> {
    await commandBus.execute(
      new ProvisionSuperAdminCommand({
        firstName: 'Nutrition',
        lastName: 'Admin',
        email: 'nutrition.e2e@fitness-test.local',
        password: 'StrongE2E!Password123',
      }),
    );

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'nutrition.e2e@fitness-test.local',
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
    await resetNutritionDatabase();
    accessToken = await setupAdminAndLogin();
  });

  afterAll(async () => {
    await resetNutritionDatabase();
    await app.close();
  });

  it('rejects unauthenticated requests to admin nutrition endpoints', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/nutrition/nutrients').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/nutrition/foods').expect(401);
  });

  it('supports Nutrients CRUD, Food Library dynamic nutrient values, empty unknown preservation, and deletion protection', async () => {
    const authHeader = `Bearer ${accessToken}`;

    // 1. Create Nutrients (Calories, Protein, Carbohydrates)
    const caloriesRes = await request(app.getHttpServer())
      .post('/api/v1/admin/nutrition/nutrients')
      .set('Authorization', authHeader)
      .send({ name: 'Calories', unit: 'KCAL', description: 'Total energy' })
      .expect(201);
    const caloriesId = caloriesRes.body.data.id as string;

    const proteinRes = await request(app.getHttpServer())
      .post('/api/v1/admin/nutrition/nutrients')
      .set('Authorization', authHeader)
      .send({ name: 'Protein', unit: 'G' })
      .expect(201);
    const proteinId = proteinRes.body.data.id as string;

    const carbsRes = await request(app.getHttpServer())
      .post('/api/v1/admin/nutrition/nutrients')
      .set('Authorization', authHeader)
      .send({ name: 'Carbohydrates', unit: 'G' })
      .expect(201);
    const carbsId = carbsRes.body.data.id as string;

    // Duplicate case-insensitive nutrient name must return 409
    const dupNutrient = await request(app.getHttpServer())
      .post('/api/v1/admin/nutrition/nutrients')
      .set('Authorization', authHeader)
      .send({ name: 'protein', unit: 'G' })
      .expect(409);
    expect(dupNutrient.body.error.code).toBe(NUTRITION_ERROR_CODES.NUTRIENT_NAME_CONFLICT);

    // 2. Create Food omitting Carbohydrates (unknown stays absent, NOT zero)
    const riceRes = await request(app.getHttpServer())
      .post('/api/v1/admin/nutrition/foods')
      .set('Authorization', authHeader)
      .send({
        name: 'Cooked White Rice',
        baseQuantityGrams: 100,
        description: 'Steamed white rice',
        nutrientValues: [
          { nutrientId: caloriesId, value: 130 },
          { nutrientId: proteinId, value: 2.7 },
        ],
      })
      .expect(201);
    const riceId = riceRes.body.data.id as string;
    expect(riceRes.body.data.baseQuantityGrams).toBe(100);
    expect(riceRes.body.data.nutrientValues).toHaveLength(2);
    expect(
      riceRes.body.data.nutrientValues.some(
        (n: { nutrientId: string }) => n.nutrientId === carbsId,
      ),
    ).toBe(false);

    // Duplicate nutrient ID in single food rejected with 400
    await request(app.getHttpServer())
      .post('/api/v1/admin/nutrition/foods')
      .set('Authorization', authHeader)
      .send({
        name: 'Duplicate Nutrient Food',
        baseQuantityGrams: 100,
        nutrientValues: [
          { nutrientId: proteinId, value: 5 },
          { nutrientId: proteinId, value: 6 },
        ],
      })
      .expect(400);

    // Referenced Nutrient cannot be deleted while assigned to Food
    const blockedDelete = await request(app.getHttpServer())
      .delete(`/api/v1/admin/nutrition/nutrients/${proteinId}`)
      .set('Authorization', authHeader)
      .expect(422);
    expect(blockedDelete.body.error.code).toBe(NUTRITION_ERROR_CODES.NUTRIENT_IN_USE);

    // 3. Create new Nutrient (Fiber) and update existing Food to include Carbs & Fiber decimals
    const fiberRes = await request(app.getHttpServer())
      .post('/api/v1/admin/nutrition/nutrients')
      .set('Authorization', authHeader)
      .send({ name: 'Fiber', unit: 'G' })
      .expect(201);
    const fiberId = fiberRes.body.data.id as string;

    const updatedRice = await request(app.getHttpServer())
      .patch(`/api/v1/admin/nutrition/foods/${riceId}`)
      .set('Authorization', authHeader)
      .send({
        baseQuantityGrams: 150,
        nutrientValues: [
          { nutrientId: caloriesId, value: 195 },
          { nutrientId: proteinId, value: 4.05 },
          { nutrientId: carbsId, value: 42.3 },
          { nutrientId: fiberId, value: 0.6 },
        ],
      })
      .expect(200);
    expect(updatedRice.body.data.baseQuantityGrams).toBe(150);
    expect(updatedRice.body.data.nutrientValues).toHaveLength(4);

    // Search Food Library & Get by ID
    const listFoods = await request(app.getHttpServer())
      .get('/api/v1/admin/nutrition/foods?search=Rice')
      .set('Authorization', authHeader)
      .expect(200);
    expect(listFoods.body.data).toHaveLength(1);

    const getFood = await request(app.getHttpServer())
      .get(`/api/v1/admin/nutrition/foods/${riceId}`)
      .set('Authorization', authHeader)
      .expect(200);
    expect(getFood.body.data.name).toBe('Cooked White Rice');

    // Renaming Protein preserves immutable code & all existing Food associations
    const renamedProtein = await request(app.getHttpServer())
      .patch(`/api/v1/admin/nutrition/nutrients/${proteinId}`)
      .set('Authorization', authHeader)
      .send({ name: 'Dietary Protein' })
      .expect(200);
    expect(renamedProtein.body.data.code).toBe('PROTEIN');

    const afterRenameFood = await request(app.getHttpServer())
      .get(`/api/v1/admin/nutrition/foods/${riceId}`)
      .set('Authorization', authHeader)
      .expect(200);
    const linkedProtein = afterRenameFood.body.data.nutrientValues.find(
      (v: { nutrientId: string }) => v.nutrientId === proteinId,
    );
    expect(linkedProtein.nutrientName).toBe('Dietary Protein');
    expect(linkedProtein.nutrientCode).toBe('PROTEIN');
    expect(linkedProtein.value).toBe(4.05);

    // Deleting Food does NOT delete Nutrients, and afterwards Protein can be deleted cleanly
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/nutrition/foods/${riceId}`)
      .set('Authorization', authHeader)
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/admin/nutrition/nutrients/${proteinId}`)
      .set('Authorization', authHeader)
      .expect(200);
  });
});
