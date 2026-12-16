'use client';

import {
  type FoodDto,
  type FoodNutrientValueInput,
  NUTRITION_ERROR_CODES,
} from '@fitness/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { LoadingState } from '@/components/common/loading-state';
import { FormError } from '@/components/forms/form-error';
import { NumberField } from '@/components/forms/number-field';
import { TextField } from '@/components/forms/text-field';
import { TextareaField } from '@/components/forms/textarea-field';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiClientError, getApiErrorMessage } from '@/lib/api/api-error';

import { useNutrientsQuery } from '../hooks/use-nutrients';
import { NUTRIENT_UNIT_SHORT_LABELS } from '../utils/nutrition-labels';

const foodFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Food name is required.')
    .max(160, 'Food name must be at most 160 characters.'),
  baseQuantityGrams: z
    .number({ message: 'Quantity in grams is required.' })
    .gt(0, 'Quantity in grams must be greater than 0.')
    .max(100000, 'Quantity in grams is too large.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be at most 2000 characters.')
    .optional(),
});

export type FoodFormValues = z.infer<typeof foodFormSchema>;

function buildInitialNutrientMap(initialFood?: FoodDto): Record<string, string> {
  const map: Record<string, string> = {};
  if (!initialFood) return map;
  for (const item of initialFood.nutrientValues) {
    map[item.nutrientId] = String(item.value);
  }
  return map;
}

interface FoodFormProps {
  formId: string;
  initialFood?: FoodDto;
  isSubmitting: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  onSubmitPayload: (payload: {
    name: string;
    baseQuantityGrams: number;
    description: string | null;
    nutrientValues: FoodNutrientValueInput[];
  }) => Promise<void>;
}

export function FoodForm({
  formId,
  initialFood,
  isSubmitting,
  onDirtyChange,
  onSubmitPayload,
}: FoodFormProps) {
  const [nutrientInputs, setNutrientInputs] = useState<Record<string, string>>(() =>
    buildInitialNutrientMap(initialFood),
  );
  const [nutrientErrors, setNutrientErrors] = useState<Record<string, string>>({});

  const nutrientsQuery = useNutrientsQuery({
    page: 1,
    limit: 100,
    sortBy: 'name',
    sortOrder: 'asc',
  });

  const form = useForm<FoodFormValues>({
    resolver: zodResolver(foodFormSchema),
    defaultValues: {
      name: initialFood?.name ?? '',
      baseQuantityGrams: initialFood?.baseQuantityGrams ?? 100,
      description: initialFood?.description ?? '',
    },
  });

  const watchedQty = useWatch({ control: form.control, name: 'baseQuantityGrams' });

  const allNutrients = useMemo(() => {
    const fromMaster = nutrientsQuery.data?.data ?? [];
    const byId = new Map(fromMaster.map((n) => [n.id, n]));
    for (const item of initialFood?.nutrientValues ?? []) {
      if (!byId.has(item.nutrientId)) {
        byId.set(item.nutrientId, {
          id: item.nutrientId,
          code: item.nutrientCode,
          name: item.nutrientName,
          unit: item.unit,
          description: null,
          referencedFoodCount: 1,
          createdAt: initialFood?.createdAt ?? '',
          updatedAt: initialFood?.updatedAt ?? '',
        });
      }
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [nutrientsQuery.data, initialFood]);

  const initialSerialized = useMemo(() => {
    const base = buildInitialNutrientMap(initialFood);
    return Object.entries(base)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join('|');
  }, [initialFood]);

  const currentSerialized = useMemo(() => {
    return Object.entries(nutrientInputs)
      .filter(([, val]) => val.trim() !== '')
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v.trim()}`)
      .join('|');
  }, [nutrientInputs]);

  const isDirty = form.formState.isDirty || initialSerialized !== currentSerialized;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (isDirty) event.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    form.clearErrors('root');

    const nextNutrientErrors: Record<string, string> = {};
    const nutrientValues: FoodNutrientValueInput[] = [];

    for (const nutrient of allNutrients) {
      const raw = (nutrientInputs[nutrient.id] ?? '').trim();
      if (raw === '') {
        // Unknown values stay omitted instead of defaulting to zero.
        continue;
      }
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1000000) {
        nextNutrientErrors[nutrient.id] = 'Enter a valid non-negative number.';
        continue;
      }
      nutrientValues.push({
        nutrientId: nutrient.id,
        value: parsed,
      });
    }

    if (Object.keys(nextNutrientErrors).length > 0) {
      setNutrientErrors(nextNutrientErrors);
      return;
    }

    setNutrientErrors({});
    try {
      await onSubmitPayload({
        name: values.name.trim(),
        baseQuantityGrams: values.baseQuantityGrams,
        description: values.description?.trim() || null,
        nutrientValues,
      });
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.code === NUTRITION_ERROR_CODES.FOOD_NAME_CONFLICT
      ) {
        form.setError('name', { type: 'server', message: error.message });
        return;
      }
      form.setError('root', {
        type: 'server',
        message: getApiErrorMessage(error, 'Unable to save food item. Please try again.'),
      });
    }
  });

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-6" noValidate>
      <FormError message={form.formState.errors.root?.message} />

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Basic Details</h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            control={form.control}
            name="name"
            label="Food Name"
            required
            placeholder="e.g. Cooked White Rice"
            disabled={isSubmitting}
          />
          <NumberField
            control={form.control}
            name="baseQuantityGrams"
            label="Quantity in Grams"
            required
            min={0.01}
            step={0.01}
            disabled={isSubmitting}
          />
        </div>

        <TextareaField
          control={form.control}
          name="description"
          label="Description"
          rows={2}
          placeholder="Optional description or preparation note..."
          disabled={isSubmitting}
        />
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Nutritional Values</h3>
            <p className="text-xs text-muted-foreground">
              Values per {Number.isFinite(watchedQty) && watchedQty > 0 ? watchedQty : 100} g. Leave
              unknown values empty.
            </p>
          </div>
        </div>

        {nutrientsQuery.isLoading ? (
          <LoadingState rows={4} />
        ) : allNutrients.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
            No nutrients configured yet. Add nutrients in the Nutrients module first.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {allNutrients.map((nutrient) => {
              const inputId = `food-nutrient-${nutrient.id}`;
              const unitLabel = NUTRIENT_UNIT_SHORT_LABELS[nutrient.unit];
              const fieldError = nutrientErrors[nutrient.id];

              return (
                <div
                  key={nutrient.id}
                  className="space-y-1.5 rounded-lg border border-border bg-card p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={inputId} className="text-[13px] font-medium text-foreground">
                      {nutrient.name}
                    </Label>
                    <Badge variant="secondary" className="text-[11px]">
                      {unitLabel}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      id={inputId}
                      type="number"
                      min={0}
                      step="any"
                      placeholder="Empty if unknown"
                      value={nutrientInputs[nutrient.id] ?? ''}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(fieldError)}
                      onChange={(event) => {
                        const val = event.target.value;
                        setNutrientInputs((prev) => ({
                          ...prev,
                          [nutrient.id]: val,
                        }));
                        setNutrientErrors((prev) => {
                          if (!prev[nutrient.id]) return prev;
                          const next = { ...prev };
                          delete next[nutrient.id];
                          return next;
                        });
                      }}
                    />
                  </div>
                  {fieldError ? <p className="text-xs text-destructive">{fieldError}</p> : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </form>
  );
}
