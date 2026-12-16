import { CORE_NUTRIENT_CODES } from '@fitness/contracts';

import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

import { type NutrientUnit } from '../enums/nutrition.enums';

const CORE_CODE_ALIASES: Array<{ code: string; names: string[] }> = [
  { code: CORE_NUTRIENT_CODES.CALORIES, names: ['calories', 'calorie', 'energy'] },
  { code: CORE_NUTRIENT_CODES.PROTEIN, names: ['protein', 'proteins', 'protien'] },
  {
    code: CORE_NUTRIENT_CODES.CARBOHYDRATES,
    names: ['carbohydrates', 'carbohydrate', 'carbs', 'carb'],
  },
  { code: CORE_NUTRIENT_CODES.FAT, names: ['fat', 'fats', 'total fat'] },
  { code: CORE_NUTRIENT_CODES.FIBER, names: ['fiber', 'fibre', 'dietary fiber', 'dietary fibre'] },
];

export function deriveCanonicalNutrientCode(name: string): string {
  const normalized = name.trim().toLowerCase();
  for (const entry of CORE_CODE_ALIASES) {
    if (entry.names.includes(normalized)) {
      return entry.code;
    }
  }
  const fallback = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);

  return fallback || 'NUTRIENT';
}

export interface NutrientProps {
  id: string;
  code: string;
  name: string;
  unit: NutrientUnit;
  description: string | null;
  referencedFoodCount: number;
  createdByAdminId: string | null;
  updatedByAdminId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class NutrientEntity {
  private constructor(public readonly props: NutrientProps) {}

  static create(input: NutrientProps): NutrientEntity {
    const trimmedName = input.name.trim();
    const trimmedCode = input.code.trim().toUpperCase();
    NutrientEntity.assertInvariants(trimmedName, trimmedCode);

    return new NutrientEntity({
      ...input,
      code: trimmedCode,
      name: trimmedName,
      description: input.description?.trim() || null,
    });
  }

  static rehydrate(props: NutrientProps): NutrientEntity {
    return new NutrientEntity(props);
  }

  get id(): string {
    return this.props.id;
  }

  update(patch: {
    name?: string;
    unit?: NutrientUnit;
    description?: string | null;
    updatedByAdminId?: string | null;
    updatedAt: Date;
  }): NutrientEntity {
    const nextName = patch.name !== undefined ? patch.name.trim() : this.props.name;
    // Internal code stays immutable when the display name changes.
    NutrientEntity.assertInvariants(nextName, this.props.code);

    return new NutrientEntity({
      ...this.props,
      name: nextName,
      unit: patch.unit !== undefined ? patch.unit : this.props.unit,
      description:
        patch.description !== undefined
          ? patch.description?.trim() || null
          : this.props.description,
      updatedByAdminId:
        patch.updatedByAdminId !== undefined ? patch.updatedByAdminId : this.props.updatedByAdminId,
      updatedAt: patch.updatedAt,
    });
  }

  private static assertInvariants(name: string, code: string): void {
    if (!name) {
      throw new DomainValidationException('Nutrient name is required.', [
        { field: 'name', message: 'Nutrient name is required.' },
      ]);
    }
    if (!code) {
      throw new DomainValidationException('Nutrient internal code is required.', [
        { field: 'code', message: 'Nutrient internal code is required.' },
      ]);
    }
  }
}
