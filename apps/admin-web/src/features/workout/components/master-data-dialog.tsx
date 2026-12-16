'use client';

import { type BodyRegionDto, slugPattern, WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect, useId } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

import { FormError } from '@/components/forms/form-error';
import { NumberField } from '@/components/forms/number-field';
import { SelectField } from '@/components/forms/select-field';
import { TextField } from '@/components/forms/text-field';
import { TextareaField } from '@/components/forms/textarea-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ApiClientError, getApiErrorMessage } from '@/lib/api/api-error';

import { BODY_REGION_LABELS, slugifyText } from '../utils/workout-labels';

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(120, 'Name must be at most 120 characters.'),
  slug: z
    .string()
    .trim()
    .max(140, 'Slug must be at most 140 characters.')
    .refine((value) => value === '' || (value.length >= 2 && slugPattern.test(value)), {
      message:
        'Slug must be at least 2 characters and contain lowercase letters, numbers, and hyphens only.',
    })
    .optional(),
  bodyRegion: z.enum(['UPPER_BODY', 'LOWER_BODY', 'CORE', 'FULL_BODY']).optional(),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be at most 2000 characters.')
    .optional(),
  displayOrder: z
    .number({ error: 'Display order must be a whole number.' })
    .int('Display order must be a whole number.')
    .min(0, 'Display order cannot be negative.')
    .max(9999, 'Display order must be 9999 or less.'),
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

export type MasterDataFormValues = z.infer<typeof formSchema>;

const KNOWN_FIELDS = new Set<keyof MasterDataFormValues>([
  'name',
  'slug',
  'bodyRegion',
  'description',
  'displayOrder',
  'status',
]);

const NAME_CONFLICT_CODES = new Set<string>([
  WORKOUT_ERROR_CODES.CATEGORY_NAME_CONFLICT,
  WORKOUT_ERROR_CODES.MUSCLE_GROUP_NAME_CONFLICT,
  WORKOUT_ERROR_CODES.EQUIPMENT_NAME_CONFLICT,
]);

const SLUG_CONFLICT_CODES = new Set<string>([
  WORKOUT_ERROR_CODES.CATEGORY_SLUG_CONFLICT,
  WORKOUT_ERROR_CODES.MUSCLE_GROUP_SLUG_CONFLICT,
  WORKOUT_ERROR_CODES.EQUIPMENT_SLUG_CONFLICT,
]);

function applyServerSubmissionError(
  error: unknown,
  form: UseFormReturn<MasterDataFormValues>,
): void {
  if (error instanceof ApiClientError) {
    let mappedField = false;

    if (error.details?.length) {
      for (const detail of error.details) {
        const fieldName = detail.field as keyof MasterDataFormValues;
        if (KNOWN_FIELDS.has(fieldName)) {
          form.setError(fieldName, { type: 'server', message: detail.message });
          mappedField = true;
        }
      }
    }

    if (NAME_CONFLICT_CODES.has(error.code)) {
      form.setError('name', { type: 'server', message: error.message });
      mappedField = true;
    } else if (SLUG_CONFLICT_CODES.has(error.code)) {
      form.setError('slug', { type: 'server', message: error.message });
      mappedField = true;
    }

    if (!mappedField) {
      form.setError('root', {
        type: 'server',
        message: getApiErrorMessage(error, 'Unable to save changes. Please try again.'),
      });
    }
    return;
  }

  form.setError('root', {
    type: 'server',
    message: getApiErrorMessage(error, 'Unable to save changes. Please try again.'),
  });
}

interface MasterDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  createSubmitLabel?: string;
  createSubmittingLabel?: string;
  includeBodyRegion?: boolean;
  initialValues?: {
    id: string;
    name: string;
    slug: string;
    bodyRegion?: BodyRegionDto;
    description: string | null;
    displayOrder: number;
    status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  } | null;
  isSubmitting?: boolean;
  onSubmit: (values: MasterDataFormValues) => Promise<void>;
}

const BODY_REGION_OPTIONS = (Object.keys(BODY_REGION_LABELS) as BodyRegionDto[]).map((key) => ({
  label: BODY_REGION_LABELS[key],
  value: key,
}));

export function MasterDataDialog({
  open,
  onOpenChange,
  title,
  description,
  createSubmitLabel = 'Create',
  createSubmittingLabel = 'Creating...',
  includeBodyRegion = false,
  initialValues,
  isSubmitting = false,
  onSubmit,
}: MasterDataDialogProps) {
  const isEditing = Boolean(initialValues);
  const isArchived = initialValues?.status === 'ARCHIVED';
  const formId = useId();

  const schema = includeBodyRegion
    ? formSchema.refine((d) => Boolean(d.bodyRegion), {
        message: 'Body region is required.',
        path: ['bodyRegion'],
      })
    : formSchema;

  const form = useForm<MasterDataFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      slug: '',
      bodyRegion: includeBodyRegion ? 'UPPER_BODY' : undefined,
      description: '',
      displayOrder: 0,
      status: 'ACTIVE',
    },
  });

  useEffect(() => {
    form.clearErrors();
    if (open) {
      form.reset({
        name: initialValues?.name ?? '',
        slug: initialValues?.slug ?? '',
        bodyRegion: includeBodyRegion ? (initialValues?.bodyRegion ?? 'UPPER_BODY') : undefined,
        description: initialValues?.description ?? '',
        displayOrder: initialValues?.displayOrder ?? 0,
        status: initialValues?.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      });
    } else {
      form.reset({
        name: '',
        slug: '',
        bodyRegion: includeBodyRegion ? 'UPPER_BODY' : undefined,
        description: '',
        displayOrder: 0,
        status: 'ACTIVE',
      });
    }
  }, [open, initialValues, includeBodyRegion, form]);

  const submitting = isSubmitting || form.formState.isSubmitting;
  const rootErrorMessage = form.formState.errors.root?.message;

  const handleOpenChange = (nextOpen: boolean) => {
    if (submitting && !nextOpen) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const handleNameBlur = () => {
    const currentSlug = form.getValues('slug');
    const currentName = form.getValues('name');
    if (!currentSlug && currentName.trim().length >= 2) {
      form.setValue('slug', slugifyText(currentName), { shouldValidate: true });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[500px]"
        onInteractOutside={(event) => {
          if (submitting) {
            event.preventDefault();
          }
        }}
        onEscapeKeyDown={(event) => {
          if (submitting) {
            event.preventDefault();
          }
        }}
      >
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form
          id={formId}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-4"
          noValidate
          onSubmit={form.handleSubmit(async (values) => {
            if (submitting) {
              return;
            }
            form.clearErrors('root');
            try {
              await onSubmit({
                ...values,
                slug: values.slug?.trim() || undefined,
                description: values.description?.trim() || undefined,
              });
            } catch (error) {
              applyServerSubmissionError(error, form);
            }
          })}
        >
          <FormError message={rootErrorMessage} />

          <div onBlur={handleNameBlur}>
            <TextField
              control={form.control}
              name="name"
              label="Name"
              placeholder="e.g. Strength Training"
              required
              disabled={submitting}
            />
          </div>

          <TextField
            control={form.control}
            name="slug"
            label="Slug"
            placeholder="auto-generated-from-name"
            description="URL-friendly unique identifier (auto-generated if left blank)."
            disabled={submitting}
          />

          {includeBodyRegion ? (
            <SelectField
              control={form.control}
              name="bodyRegion"
              label="Body Region"
              options={BODY_REGION_OPTIONS}
              required
              disabled={submitting}
            />
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumberField
              control={form.control}
              name="displayOrder"
              label="Display Order"
              min={0}
              max={9999}
              disabled={submitting}
            />
            <SelectField
              control={form.control}
              name="status"
              label="Status"
              options={[
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
              ]}
              required
              disabled={submitting || isArchived}
              description={
                isArchived
                  ? 'Archived items must be restored before changing active/inactive status.'
                  : undefined
              }
            />
          </div>

          <TextareaField
            control={form.control}
            name="description"
            label="Description"
            placeholder="Optional notes or guidance..."
            rows={3}
            disabled={submitting}
          />
        </form>

        <DialogFooter className="shrink-0 border-t border-border bg-muted/20 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                {isEditing ? 'Saving...' : createSubmittingLabel}
              </>
            ) : isEditing ? (
              'Save Changes'
            ) : (
              createSubmitLabel
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
