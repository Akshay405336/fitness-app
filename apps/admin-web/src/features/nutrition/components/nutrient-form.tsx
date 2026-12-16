'use client';

import { type NutrientDto, type NutrientUnitDto, NUTRITION_ERROR_CODES } from '@fitness/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { FormError } from '@/components/forms/form-error';
import { SelectField } from '@/components/forms/select-field';
import { TextField } from '@/components/forms/text-field';
import { TextareaField } from '@/components/forms/textarea-field';
import { ApiClientError, getApiErrorMessage } from '@/lib/api/api-error';

import { NUTRIENT_UNIT_LABELS } from '../utils/nutrition-labels';

const nutrientFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nutrient name is required.')
    .max(120, 'Nutrient name must be at most 120 characters.'),
  unit: z.enum(['G', 'MG', 'MCG', 'KCAL'], {
    message: 'Unit is required.',
  }),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be at most 2000 characters.')
    .optional(),
});

export type NutrientFormValues = z.infer<typeof nutrientFormSchema>;

const UNIT_OPTIONS = (Object.keys(NUTRIENT_UNIT_LABELS) as NutrientUnitDto[]).map((unit) => ({
  label: NUTRIENT_UNIT_LABELS[unit],
  value: unit,
}));

interface NutrientFormProps {
  formId: string;
  initialNutrient?: NutrientDto;
  isSubmitting: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  onSubmitPayload: (payload: {
    name: string;
    unit: NutrientUnitDto;
    description: string | null;
  }) => Promise<void>;
}

export function NutrientForm({
  formId,
  initialNutrient,
  isSubmitting,
  onDirtyChange,
  onSubmitPayload,
}: NutrientFormProps) {
  const form = useForm<NutrientFormValues>({
    resolver: zodResolver(nutrientFormSchema),
    defaultValues: {
      name: initialNutrient?.name ?? '',
      unit: initialNutrient?.unit ?? 'G',
      description: initialNutrient?.description ?? '',
    },
  });

  const isDirty = form.formState.isDirty;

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

    try {
      await onSubmitPayload({
        name: values.name.trim(),
        unit: values.unit,
        description: values.description?.trim() || null,
      });
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.code === NUTRITION_ERROR_CODES.NUTRIENT_NAME_CONFLICT
      ) {
        form.setError('name', { type: 'server', message: error.message });
        return;
      }
      form.setError('root', {
        type: 'server',
        message: getApiErrorMessage(error, 'Unable to save nutrient. Please try again.'),
      });
    }
  });

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormError message={form.formState.errors.root?.message} />

      <TextField
        control={form.control}
        name="name"
        label="Nutrient Name"
        required
        placeholder="e.g. Protein"
        disabled={isSubmitting}
      />

      <SelectField
        control={form.control}
        name="unit"
        label="Unit"
        required
        options={UNIT_OPTIONS}
        disabled={isSubmitting}
      />

      <TextareaField
        control={form.control}
        name="description"
        label="Description"
        rows={3}
        placeholder="Optional notes about this nutrient..."
        disabled={isSubmitting}
      />
    </form>
  );
}
