'use client';

import {
  type MediaAssetDto,
  WORKOUT_ERROR_CODES,
  type WorkoutPackageDetailDto,
  type WorkoutWeekSummaryDto,
} from '@fitness/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, ChevronsUpDown, GripVertical, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { FormError } from '@/components/forms/form-error';
import { FormField } from '@/components/forms/form-field';
import { TextField } from '@/components/forms/text-field';
import { TextareaField } from '@/components/forms/textarea-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ApiClientError, getApiErrorMessage } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';

import { useWorkoutWeeksQuery } from '../hooks/use-workout-weeks';
import { formatMinutesAndSeconds } from '../utils/workout-labels';
import { MediaUploadControl } from './media-upload-control';

const packageFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Package name is required.')
    .max(180, 'Package name must be at most 180 characters.'),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be at most 5000 characters.')
    .optional(),
});

export type PackageFormValues = z.infer<typeof packageFormSchema>;

interface SelectedWeekEntry {
  occurrenceId: string;
  week: WorkoutWeekSummaryDto;
}

function createOccurrenceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `week-occ-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface PackageFormProps {
  formId: string;
  initialPackage?: WorkoutPackageDetailDto;
  isSubmitting: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  onSubmitPayload: (payload: {
    name: string;
    description: string | null;
    coverMediaId: string | null;
    weekIds: string[];
  }) => Promise<void>;
}

export function PackageForm({
  formId,
  initialPackage,
  isSubmitting,
  onDirtyChange,
  onSubmitPayload,
}: PackageFormProps) {
  const [coverMedia, setCoverMedia] = useState<MediaAssetDto | null>(
    initialPackage?.coverMedia ?? null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pendingWeeks, setPendingWeeks] = useState<WorkoutWeekSummaryDto[]>([]);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [selectedEntries, setSelectedEntries] = useState<SelectedWeekEntry[]>(() =>
    initialPackage
      ? initialPackage.weeks
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((item) => ({
            occurrenceId: item.id,
            week: {
              id: item.workoutWeekId,
              name: item.weekName,
              totalDays: item.totalDays,
              totalWorkoutDays: item.totalWorkoutDays,
              totalRestDays: item.totalRestDays,
              totalExercises: item.totalExercises,
              totalDurationSeconds: item.totalDurationSeconds,
              createdAt: initialPackage.createdAt,
              updatedAt: initialPackage.updatedAt,
            },
          }))
      : [],
  );

  const weeksQuery = useWorkoutWeeksQuery({
    page: 1,
    limit: 100,
    search: pickerSearch.trim() || undefined,
    sortBy: 'name',
    sortOrder: 'asc',
  });

  const form = useForm<PackageFormValues>({
    resolver: zodResolver(packageFormSchema),
    defaultValues: {
      name: initialPackage?.name ?? '',
      description: initialPackage?.description ?? '',
    },
  });

  const availableWeeks = useMemo(() => weeksQuery.data?.data ?? [], [weeksQuery.data]);
  const liveWeekById = useMemo(() => {
    const map = new Map<string, WorkoutWeekSummaryDto>();
    for (const w of availableWeeks) {
      map.set(w.id, w);
    }
    return map;
  }, [availableWeeks]);

  const resolvedEntries = useMemo(
    () =>
      selectedEntries.map((entry) => ({
        ...entry,
        week: liveWeekById.get(entry.week.id) ?? entry.week,
      })),
    [selectedEntries, liveWeekById],
  );

  const initialWeekIds = useMemo(
    () =>
      initialPackage
        ? initialPackage.weeks
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((w) => w.workoutWeekId)
        : [],
    [initialPackage],
  );

  const selectedWeekIds = useMemo(
    () => selectedEntries.map((item) => item.week.id),
    [selectedEntries],
  );

  const pendingIdSet = useMemo(() => new Set(pendingWeeks.map((w) => w.id)), [pendingWeeks]);

  const weeksChanged =
    selectedWeekIds.length !== initialWeekIds.length ||
    selectedWeekIds.some((id, idx) => id !== initialWeekIds[idx]);

  const isDirty =
    form.formState.isDirty ||
    (coverMedia?.id ?? null) !== (initialPackage?.coverMedia?.id ?? null) ||
    weeksChanged ||
    pendingWeeks.length > 0;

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

  const summary = useMemo(() => {
    return resolvedEntries.reduce(
      (acc, entry) => ({
        totalWeeks: acc.totalWeeks + 1,
        totalDays: acc.totalDays + entry.week.totalDays,
        totalWorkoutDays: acc.totalWorkoutDays + entry.week.totalWorkoutDays,
        totalRestDays: acc.totalRestDays + entry.week.totalRestDays,
        totalExercises: acc.totalExercises + entry.week.totalExercises,
        totalDurationSeconds: acc.totalDurationSeconds + entry.week.totalDurationSeconds,
      }),
      {
        totalWeeks: 0,
        totalDays: 0,
        totalWorkoutDays: 0,
        totalRestDays: 0,
        totalExercises: 0,
        totalDurationSeconds: 0,
      },
    );
  }, [resolvedEntries]);

  const handleTogglePendingWeek = (week: WorkoutWeekSummaryDto) => {
    setPendingWeeks((prev) =>
      prev.some((item) => item.id === week.id)
        ? prev.filter((item) => item.id !== week.id)
        : [...prev, week],
    );
  };

  const handleRemovePendingChip = (weekId: string) => {
    setPendingWeeks((prev) => prev.filter((item) => item.id !== weekId));
  };

  const handleAddSelectedWeeks = () => {
    if (pendingWeeks.length === 0) return;
    setSelectedEntries((prev) => [
      ...prev,
      ...pendingWeeks.map((week) => ({
        occurrenceId: createOccurrenceId(),
        week,
      })),
    ]);
    setPendingWeeks([]);
    setPickerSearch('');
    setPickerOpen(false);
  };

  const handleRemoveOccurrence = (occurrenceId: string) => {
    setSelectedEntries((prev) => prev.filter((item) => item.occurrenceId !== occurrenceId));
  };

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= selectedEntries.length ||
      toIndex >= selectedEntries.length
    ) {
      return;
    }

    setSelectedEntries((prev) => {
      const next = prev.slice();
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return prev;
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const addButtonLabel =
    pendingWeeks.length === 0
      ? 'Add Weeks'
      : pendingWeeks.length === 1
        ? 'Add 1 Week'
        : `Add ${pendingWeeks.length} Weeks`;

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    form.clearErrors('root');

    try {
      await onSubmitPayload({
        name: values.name.trim(),
        description: values.description?.trim() || null,
        coverMediaId: coverMedia?.id ?? null,
        weekIds: selectedEntries.map((entry) => entry.week.id),
      });
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.code === WORKOUT_ERROR_CODES.PACKAGE_TITLE_CONFLICT
      ) {
        form.setError('name', { type: 'server', message: error.message });
        return;
      }
      form.setError('root', {
        type: 'server',
        message: getApiErrorMessage(error, 'Unable to save workout package. Please try again.'),
      });
    }
  });

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5" noValidate>
      <FormError message={form.formState.errors.root?.message} />

      <TextField
        control={form.control}
        name="name"
        label="Package Name"
        required
        placeholder="e.g. Full Body Workout"
        disabled={isSubmitting}
      />

      <TextareaField
        control={form.control}
        name="description"
        label="Description"
        rows={3}
        placeholder="Describe this workout programme..."
        disabled={isSubmitting}
      />

      <MediaUploadControl
        label="Cover Image"
        acceptKind="IMAGE"
        purpose="PACKAGE_COVER"
        value={coverMedia}
        onChange={setCoverMedia}
        disabled={isSubmitting}
        description="Optional cover image for the workout package."
      />

      <FormField
        label="Week Configuration"
        htmlFor="workout-package-weeks-dropdown"
        description="Select one or more Workout Weeks and click Add Weeks. You can add the same Workout Week multiple times."
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button
                id="workout-package-weeks-dropdown"
                type="button"
                variant="outline"
                disabled={isSubmitting}
                className="h-auto min-h-10 w-full justify-between font-normal sm:flex-1"
              >
                <div className="flex flex-wrap items-center gap-1 text-left">
                  {pendingWeeks.length === 0 ? (
                    <span className="text-muted-foreground">Select workout weeks...</span>
                  ) : (
                    pendingWeeks.map((week) => (
                      <Badge key={week.id} variant="secondary" className="gap-1 text-xs">
                        <span>{week.name}</span>
                        {!isSubmitting ? (
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label={`Remove ${week.name} from selection`}
                            className="cursor-pointer rounded-xs hover:text-destructive"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleRemovePendingChip(week.id);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                event.stopPropagation();
                                handleRemovePendingChip(week.id);
                              }
                            }}
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </span>
                        ) : null}
                      </Badge>
                    ))
                  )}
                </div>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-0"
              align="start"
            >
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Search workout weeks..."
                  value={pickerSearch}
                  onValueChange={setPickerSearch}
                />
                <CommandList>
                  <CommandEmpty>
                    {weeksQuery.isLoading ? 'Loading workout weeks...' : 'No workout weeks found.'}
                  </CommandEmpty>
                  <CommandGroup>
                    {availableWeeks.map((week) => {
                      const isChecked = pendingIdSet.has(week.id);
                      return (
                        <CommandItem
                          key={week.id}
                          value={week.name}
                          onSelect={() => handleTogglePendingWeek(week)}
                          className="gap-2.5"
                        >
                          <Checkbox
                            checked={isChecked}
                            aria-label={`Select ${week.name}`}
                            className="pointer-events-none"
                          />
                          <div className="flex flex-1 items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-medium">{week.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {week.totalWorkoutDays} workout · {week.totalRestDays} rest ·{' '}
                                {week.totalExercises} exercises
                              </p>
                            </div>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {formatMinutesAndSeconds(week.totalDurationSeconds)}
                            </span>
                          </div>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting || pendingWeeks.length === 0}
            onClick={handleAddSelectedWeeks}
            className="shrink-0"
          >
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {addButtonLabel}
          </Button>
        </div>
      </FormField>

      {resolvedEntries.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Ordered Programme Weeks ({resolvedEntries.length}) — drag rows or use arrows to reorder
          </p>
          <div className="space-y-2">
            {resolvedEntries.map((entry, idx) => {
              const weekNumber = idx + 1;
              const startDay = (weekNumber - 1) * 7 + 1;
              const endDay = weekNumber * 7;

              return (
                <div
                  key={entry.occurrenceId}
                  draggable={!isSubmitting}
                  onDragStart={() => setDraggingIndex(idx)}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (dragOverIndex !== idx) setDragOverIndex(idx);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggingIndex !== null) {
                      moveItem(draggingIndex, idx);
                    }
                    setDraggingIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDraggingIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 transition-colors',
                    draggingIndex === idx && 'opacity-50',
                    dragOverIndex === idx && draggingIndex !== idx && 'border-primary bg-accent/30',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="cursor-grab text-muted-foreground hover:text-foreground"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <div className="flex shrink-0 flex-col items-center rounded-md bg-muted px-2.5 py-1 text-center">
                      <span className="text-xs font-semibold text-foreground">
                        Week {weekNumber}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        Day {startDay}–{endDay}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {entry.week.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{entry.week.totalDays} days</span>
                        <span>·</span>
                        <span>{entry.week.totalWorkoutDays} workout</span>
                        <span>·</span>
                        <span>{entry.week.totalRestDays} rest</span>
                        <span>·</span>
                        <span>{entry.week.totalExercises} exercises</span>
                        <span>·</span>
                        <span>{formatMinutesAndSeconds(entry.week.totalDurationSeconds)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      disabled={isSubmitting || idx === 0}
                      onClick={() => moveItem(idx, idx - 1)}
                      aria-label={`Move Week ${weekNumber} (${entry.week.name}) up`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      disabled={isSubmitting || idx === resolvedEntries.length - 1}
                      onClick={() => moveItem(idx, idx + 1)}
                      aria-label={`Move Week ${weekNumber} (${entry.week.name}) down`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      disabled={isSubmitting}
                      onClick={() => handleRemoveOccurrence(entry.occurrenceId)}
                      aria-label={`Remove Week ${weekNumber} (${entry.week.name})`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
          No workout weeks added yet. Select one or more Workout Weeks above and click Add Weeks.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Total Weeks</p>
          <p className="mt-0.5 text-base font-semibold text-foreground">{summary.totalWeeks}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Total Days</p>
          <p className="mt-0.5 text-base font-semibold text-foreground">{summary.totalDays}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Workout Days</p>
          <p className="mt-0.5 text-base font-semibold text-foreground">
            {summary.totalWorkoutDays}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Rest Days</p>
          <p className="mt-0.5 text-base font-semibold text-foreground">{summary.totalRestDays}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Total Exercises</p>
          <p className="mt-0.5 text-base font-semibold text-foreground">{summary.totalExercises}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Total Duration</p>
          <p className="mt-0.5 text-base font-semibold text-foreground">
            {formatMinutesAndSeconds(summary.totalDurationSeconds)}
          </p>
        </div>
      </div>
    </form>
  );
}
