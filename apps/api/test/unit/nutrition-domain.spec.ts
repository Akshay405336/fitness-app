import { calculateScaledNutrientValue, NUTRITION_ERROR_CODES } from '@fitness/contracts';

import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { FoodEntity } from '@/modules/nutrition/domain/entities/food.entity';
import { NutrientEntity } from '@/modules/nutrition/domain/entities/nutrient.entity';
import { NutrientUnit } from '@/modules/nutrition/domain/enums/nutrition.enums';

describe('Nutrition Domain Unit Tests', () => {
  const now = new Date('2026-12-16T10:00:00.000Z');
  const uuid = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

  it('creates NutrientEntity and enforces required trimmed name while preserving immutable code on rename', () => {
    const nutrient = NutrientEntity.create({
      id: uuid(1),
      code: 'PROTEIN',
      name: '  Protein  ',
      unit: NutrientUnit.G,
      description: '  Essential macronutrient  ',
      referencedFoodCount: 0,
      createdByAdminId: null,
      updatedByAdminId: null,
      createdAt: now,
      updatedAt: now,
    });

    expect(nutrient.props.name).toBe('Protein');
    expect(nutrient.props.code).toBe('PROTEIN');
    expect(nutrient.props.description).toBe('Essential macronutrient');
    expect(nutrient.props.unit).toBe('G');

    const renamed = nutrient.update({
      name: 'Crude Protein',
      updatedAt: now,
    });
    expect(renamed.props.name).toBe('Crude Protein');
    expect(renamed.props.code).toBe('PROTEIN');

    expect(() =>
      nutrient.update({
        name: '   ',
        updatedAt: now,
      }),
    ).toThrow(DomainValidationException);
  });

  it('creates FoodEntity with decimal nutrient values, prevents duplicate nutrients, and scales accurately', () => {
    const calories = NutrientEntity.create({
      id: uuid(10),
      code: 'CALORIES',
      name: 'Calories',
      unit: NutrientUnit.KCAL,
      description: null,
      referencedFoodCount: 0,
      createdByAdminId: null,
      updatedByAdminId: null,
      createdAt: now,
      updatedAt: now,
    });

    const protein = NutrientEntity.create({
      id: uuid(11),
      code: 'PROTEIN',
      name: 'Protein',
      unit: NutrientUnit.G,
      description: null,
      referencedFoodCount: 0,
      createdByAdminId: null,
      updatedByAdminId: null,
      createdAt: now,
      updatedAt: now,
    });

    const rice = FoodEntity.create({
      id: uuid(20),
      name: '  Cooked White Rice  ',
      baseQuantityGrams: 100,
      description: null,
      nutrientValues: [
        { id: uuid(21), nutrientId: calories.id, value: 130, nutrient: calories },
        { id: uuid(22), nutrientId: protein.id, value: 2.7, nutrient: protein },
      ],
      createdByAdminId: null,
      updatedByAdminId: null,
      createdAt: now,
      updatedAt: now,
    });

    expect(rice.props.name).toBe('Cooked White Rice');
    expect(rice.calculateForQuantity(150).map((v) => v.value)).toEqual([195, 4.05]);
    expect(calculateScaledNutrientValue(2.7, 250, 100)).toBeCloseTo(6.75, 5);

    // Reject duplicate nutrient assignments on the same food item
    expect(() =>
      FoodEntity.create({
        id: uuid(30),
        name: 'Invalid Duplicate Food',
        baseQuantityGrams: 100,
        description: null,
        nutrientValues: [
          { id: uuid(31), nutrientId: protein.id, value: 2.7, nutrient: protein },
          { id: uuid(32), nutrientId: protein.id, value: 3.0, nutrient: protein },
        ],
        createdByAdminId: null,
        updatedByAdminId: null,
        createdAt: now,
        updatedAt: now,
      }),
    ).toThrow(DomainValidationException);

    // Reject non-positive quantity
    expect(() =>
      rice.update({
        baseQuantityGrams: 0,
        updatedAt: now,
      }),
    ).toThrow(DomainValidationException);
  });

  it('exposes nutrition error codes', () => {
    expect(NUTRITION_ERROR_CODES.NUTRIENT_NAME_CONFLICT).toBe('NUTRIENT_NAME_CONFLICT');
    expect(NUTRITION_ERROR_CODES.NUTRIENT_IN_USE).toBe('NUTRIENT_IN_USE');
    expect(NUTRITION_ERROR_CODES.FOOD_NAME_CONFLICT).toBe('FOOD_NAME_CONFLICT');
  });
});
