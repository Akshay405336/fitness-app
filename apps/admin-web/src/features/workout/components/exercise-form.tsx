'use client';

import {
  type CreateExerciseRequest,
  type ExerciseDetailDto,
  type MediaAssetDto,
  type UpdateExerciseRequest,
  WORKOUT_ERROR_CODES,
} from '@fitness/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { FormError } from '@/components/forms/form-error';
import { NumberField } from '@/components/forms/number-field';
import { TextField } from '@/components/forms/text-field';
import { TextareaField } from '@/components/forms/textarea-field';
import { ApiClientError, getApiErrorMessage } from '@/lib/api/api-error';

import { MediaUploadControl } from './media-upload-control';

const optionalDurationSchema = z.union([z.number(), z.nan(), z.null()]).optional();

const exerciseFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Exercise name must be at least 2 characters.').max(160),
    defaultDurationSeconds: optionalDurationSchema,
    focusAreas: z.string().trim().max(255).optional(),
    howToPerform: z.string().trim().max(5000).optional(),
    commonMistakes: z.string().trim().max(5000).optional(),
  })
  .superRefine((data, ctx) => {
    const val = data.defaultDurationSeconds;
    if (val !== undefined && val !== null && !Number.isNaN(val)) {
      if (!Number.isInteger(val) || val < 1 || val > 86400) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['defaultDurationSeconds'],
          message: 'Duration must be a whole number between 1 and 86400 seconds.',
        });
      }
    }
  });

export type ExerciseFormValues = z.infer<typeof exerciseFormSchema>;

function toNullableDuration(val: number | null | undefined): number | null {
  if (val === undefined || val === null || Number.isNaN(val)) return null;
  return val;
}

function resolveInitialFocusAreas(exercise?: ExerciseDetailDto): string {
  if (!exercise) return '';
  if (exercise.focusAreas) return exercise.focusAreas;
  if (exercise.targetMusclesLabel) return exercise.targetMusclesLabel;
  if (exercise.muscleGroups.length > 0) {
    return exercise.muscleGroups.map((m) => m.name).join(', ');
  }
  return '';
}

function resolveInitialInstructions(exercise?: ExerciseDetailDto): string {
  if (!exercise) return '';
  if (exercise.howToPerform) return exercise.howToPerform;
  if (exercise.instructions.length > 0) {
    return exercise.instructions
      .map((step) => (step.title ? `${step.title}: ${step.description}` : step.description))
      .join('\n');
  }
  return '';
}

function resolveInitialCommonMistakes(exercise?: ExerciseDetailDto): string {
  if (!exercise) return '';
  return exercise.commonMistakes ?? exercise.safetyNotes ?? '';
}

interface ExerciseFormProps {
  formId: string;
  initialExercise?: ExerciseDetailDto;
  isSubmitting: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  onSubmitCreate: (payload: CreateExerciseRequest) => Promise<void>;
  onSubmitUpdate: (payload: UpdateExerciseRequest) => Promise<void>;
}

export function ExerciseForm({
  formId,
  initialExercise,
  isSubmitting,
  onDirtyChange,
  onSubmitCreate,
  onSubmitUpdate,
}: ExerciseFormProps) {
  const isEditing = Boolean(initialExercise);
  const [thumbnailMedia, setThumbnailMedia] = useState<MediaAssetDto | null>(
    initialExercise?.thumbnailMedia ?? null,
  );
  const [videoMedia, setVideoMedia] = useState<MediaAssetDto | null>(
    initialExercise?.videoMedia ?? null,
  );

  const form = useForm<ExerciseFormValues>({
    resolver: zodResolver(exerciseFormSchema),
    defaultValues: {
      name: initialExercise?.name ?? '',
      defaultDurationSeconds: initialExercise?.defaultDurationSeconds ?? null,
      focusAreas: resolveInitialFocusAreas(initialExercise),
      howToPerform: resolveInitialInstructions(initialExercise),
      commonMistakes: resolveInitialCommonMistakes(initialExercise),
    },
  });

  const isDirty =
    form.formState.isDirty ||
    (thumbnailMedia?.id ?? null) !== (initialExercise?.thumbnailMedia?.id ?? null) ||
    (videoMedia?.id ?? null) !== (initialExercise?.videoMedia?.id ?? null);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (isDirty) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const handleSubmit = form.handleSubmit(async (values) => {
    const sharedFields = {
      name: values.name.trim(),
      defaultDurationSeconds: toNullableDuration(values.defaultDurationSeconds),
      focusAreas: values.focusAreas?.trim() ? values.focusAreas.trim() : null,
      howToPerform: values.howToPerform?.trim() ? values.howToPerform.trim() : null,
      commonMistakes: values.commonMistakes?.trim() ? values.commonMistakes.trim() : null,
      thumbnailMediaId: thumbnailMedia?.id ?? null,
      videoMediaId: videoMedia?.id ?? null,
    };

    try {
      if (isEditing) {
        await onSubmitUpdate(sharedFields);
      } else {
        await onSubmitCreate({
          ...sharedFields,
          difficulty: 'BEGINNER',
          locations: ['HOME', 'GYM'],
          trackingMode: sharedFields.defaultDurationSeconds !== null ? 'DURATION' : 'REPS',
          instructions: [],
          publishImmediately: true,
          categoryIds: [],
          muscleGroups: [],
          equipmentIds: [],
          alternatives: [],
        });
      }
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.code === WORKOUT_ERROR_CODES.EXERCISE_NAME_CONFLICT
      ) {
        form.setError('name', { message: error.message });
        return;
      }
      form.setError('root', { message: getApiErrorMessage(error) });
    }
  });

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5" noValidate>
      <FormError message={form.formState.errors.root?.message} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          control={form.control}
          name="name"
          label="Exercise Name"
          required
          placeholder="e.g. Jumping Jacks"
          disabled={isSubmitting}
        />

        <NumberField
          control={form.control}
          name="defaultDurationSeconds"
          label="Duration (Seconds)"
          placeholder="e.g. 30"
          min={1}
          max={86400}
          disabled={isSubmitting}
        />
      </div>

      <TextField
        control={form.control}
        name="focusAreas"
        label="Focus Areas"
        placeholder="e.g. Full Body, Shoulders, Legs"
        disabled={isSubmitting}
      />

      <TextareaField
        control={form.control}
        name="howToPerform"
        label="Instructions"
        rows={4}
        placeholder="Stand with your feet together. Jump while spreading your legs and raising your arms overhead. Return to the starting position and repeat."
        disabled={isSubmitting}
      />

      <TextareaField
        control={form.control}
        name="commonMistakes"
        label="Common Mistakes"
        rows={3}
        placeholder="Landing too hard, keeping knees stiff and incomplete arm movements."
        disabled={isSubmitting}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <MediaUploadControl
          label="Exercise Image / GIF"
          description="JPEG, PNG, WebP, or GIF (retains animation). Max 5 MB."
          acceptKind="IMAGE"
          purpose="EXERCISE_THUMBNAIL"
          value={thumbnailMedia}
          onChange={setThumbnailMedia}
          disabled={isSubmitting}
        />

        <MediaUploadControl
          label="Demonstration Video"
          description="Optional. MP4, WebM, or MOV up to 100 MB."
          acceptKind="VIDEO"
          purpose="EXERCISE_VIDEO"
          value={videoMedia}
          onChange={setVideoMedia}
          disabled={isSubmitting}
        />
      </div>
    </form>
  );
}
