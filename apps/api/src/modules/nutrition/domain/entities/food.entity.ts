import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import { type NutrientEntity } from './nutrient.entity';

export interface FoodNutrientEntry {
  id: string;
  nutrientId: string;
  value: number;
  nutrient: NutrientEntity;
}

export interface FoodProps {
  id: string;
  name: string;
  baseQuantityGrams: number;
  description: string | null;
  nutrientValues: FoodNutrientEntry[];
  createdByAdminId: string | null;
  updatedByAdminId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class FoodEntity {
  private constructor(public readonly props: FoodProps) {}

  static create(input: FoodProps): FoodEntity {
    const trimmedName = input.name.trim();
    FoodEntity.assertInvariants(trimmedName, input.baseQuantityGrams, input.nutrientValues);

    return new FoodEntity({
      ...input,
      name: trimmedName,
      description: input.description?.trim() || null,
    });
  }

  static rehydrate(props: FoodProps): FoodEntity {
    return new FoodEntity(props);
  }

  get id(): string {
    return this.props.id;
  }

  calculateForQuantity(selectedQuantityGrams: number): Array<FoodNutrientEntry> {
    return this.props.nutrientValues.map((entry) => ({
      ...entry,
      value: (entry.value * selectedQuantityGrams) / this.props.baseQuantityGrams,
    }));
  }

  update(patch: {
    name?: string;
    baseQuantityGrams?: number;
    description?: string | null;
    nutrientValues?: FoodNutrientEntry[];
    updatedByAdminId?: string | null;
    updatedAt: Date;
  }): FoodEntity {
    const nextName = patch.name !== undefined ? patch.name.trim() : this.props.name;
    const nextBaseQuantityGrams =
      patch.baseQuantityGrams !== undefined
        ? patch.baseQuantityGrams
        : this.props.baseQuantityGrams;
    const nextNutrientValues =
      patch.nutrientValues !== undefined ? patch.nutrientValues : this.props.nutrientValues;

    FoodEntity.assertInvariants(nextName, nextBaseQuantityGrams, nextNutrientValues);

    return new FoodEntity({
      ...this.props,
      name: nextName,
      baseQuantityGrams: nextBaseQuantityGrams,
      description:
        patch.description !== undefined
          ? patch.description?.trim() || null
          : this.props.description,
      nutrientValues: nextNutrientValues,
      updatedByAdminId:
        patch.updatedByAdminId !== undefined ? patch.updatedByAdminId : this.props.updatedByAdminId,
      updatedAt: patch.updatedAt,
    });
  }

  private static assertInvariants(
    name: string,
    baseQuantityGrams: number,
    nutrientValues: FoodNutrientEntry[],
  ): void {
    if (!name) {
      throw new DomainValidationException('Food name is required.', [
        { field: 'name', message: 'Food name is required.' },
      ]);
    }
    if (!Number.isFinite(baseQuantityGrams) || baseQuantityGrams <= 0) {
      throw new DomainValidationException('Quantity in grams must be greater than 0.', [
        { field: 'baseQuantityGrams', message: 'Quantity in grams must be greater than 0.' },
      ]);
    }

    const seen = new Set<string>();
    for (const item of nutrientValues) {
      if (seen.has(item.nutrientId)) {
        throw new DomainValidationException('Each nutrient can appear only once per food item.', [
          { field: 'nutrientValues', message: 'Duplicate nutrient assignment is not allowed.' },
        ]);
      }
      seen.add(item.nutrientId);

      if (!Number.isFinite(item.value) || item.value < 0) {
        throw new DomainValidationException('Nutritional values must be non-negative numbers.', [
          { field: 'nutrientValues', message: 'Nutritional value cannot be negative.' },
        ]);
      }
    }
  }
}
