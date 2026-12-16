'use client';

import {
  type ExerciseSummaryDto,
  WORKOUT_ERROR_CODES,
  type WorkoutDayDetailDto,
} from '@fitness/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Dumbbell,
  GripVertical,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { FormError } from '@/components/forms/form-error';
import { FormField } from '@/components/forms/form-field';
import { TextField } from '@/components/forms/text-field';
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

import { useExercisesQuery } from '../hooks/use-workout-exercises';
import { formatDurationSeconds, formatMinutesAndSeconds } from '../utils/workout-labels';

const workoutDayFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Day name is required.')
    .max(160, 'Day name must be at most 160 characters.'),
});

export type WorkoutDayFormValues = z.infer<typeof workoutDayFormSchema>;

interface SelectedExerciseEntry {
  entryId: string;
  exercise: ExerciseSummaryDto;
}

function createEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `entry-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface WorkoutDayFormProps {
  formId: string;
  initialDay?: WorkoutDayDetailDto;
  isSubmitting: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  onSubmitPayload: (payload: { name: string; exerciseIds: string[] }) => Promise<void>;
}

export function WorkoutDayForm({
  formId,
  initialDay,
  isSubmitting,
  onDirtyChange,
  onSubmitPayload,
}: WorkoutDayFormProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pendingExercises, setPendingExercises] = useState<ExerciseSummaryDto[]>([]);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [selectedEntries, setSelectedEntries] = useState<SelectedExerciseEntry[]>(() =>
    initialDay
      ? initialDay.exercises
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((item) => ({
            entryId: item.id,
            exercise: item.exercise,
          }))
      : [],
  );

  const exercisesQuery = useExercisesQuery({
    page: 1,
    limit: 100,
    search: pickerSearch.trim() || undefined,
    sortBy: 'name',
    sortOrder: 'asc',
  });

  const form = useForm<WorkoutDayFormValues>({
    resolver: zodResolver(workoutDayFormSchema),
    defaultValues: {
      name: initialDay?.name ?? '',
    },
  });

  const initialExerciseIds = useMemo(
    () =>
      initialDay
        ? initialDay.exercises
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((e) => e.exerciseId)
        : [],
    [initialDay],
  );

  const selectedIds = useMemo(
    () => selectedEntries.map((item) => item.exercise.id),
    [selectedEntries],
  );

  const pendingIdSet = useMemo(
    () => new Set(pendingExercises.map((ex) => ex.id)),
    [pendingExercises],
  );

  const exercisesChanged =
    selectedIds.length !== initialExerciseIds.length ||
    selectedIds.some((id, idx) => id !== initialExerciseIds[idx]);

  const isDirty = form.formState.isDirty || exercisesChanged || pendingExercises.length > 0;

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

  const totalExercises = selectedEntries.length;
  const totalDurationSeconds = useMemo(
    () =>
      selectedEntries.reduce(
        (sum, entry) => sum + Math.max(0, entry.exercise.defaultDurationSeconds ?? 0),
        0,
      ),
    [selectedEntries],
  );

  const availableExercises = exercisesQuery.data?.data ?? [];

  const handleTogglePendingExercise = (exercise: ExerciseSummaryDto) => {
    setPendingExercises((prev) =>
      prev.some((item) => item.id === exercise.id)
        ? prev.filter((item) => item.id !== exercise.id)
        : [...prev, exercise],
    );
  };

  const handleRemovePendingChip = (exerciseId: string) => {
    setPendingExercises((prev) => prev.filter((item) => item.id !== exerciseId));
  };

  const handleAddSelectedExercises = () => {
    if (pendingExercises.length === 0) return;
    setSelectedEntries((prev) => [
      ...prev,
      ...pendingExercises.map((exercise) => ({
        entryId: createEntryId(),
        exercise,
      })),
    ]);
    setPendingExercises([]);
    setPickerSearch('');
    setPickerOpen(false);
  };

  const handleRemoveEntry = (entryId: string) => {
    setSelectedEntries((prev) => prev.filter((item) => item.entryId !== entryId));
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
    pendingExercises.length === 0
      ? 'Add Exercises'
      : pendingExercises.length === 1
        ? 'Add 1 Exercise'
        : `Add ${pendingExercises.length} Exercises`;

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await onSubmitPayload({
        name: values.name.trim(),
        exerciseIds: selectedEntries.map((entry) => entry.exercise.id),
      });
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.code === WORKOUT_ERROR_CODES.WORKOUT_DAY_NAME_CONFLICT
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

      <TextField
        control={form.control}
        name="name"
        label="Day Name"
        required
        placeholder="e.g. Day 1"
        disabled={isSubmitting}
      />

      <FormField
        label="Select Exercises"
        htmlFor="workout-day-exercises-dropdown"
        description="Check one or more exercises in order, then click Add Exercises. Previously added exercises remain available to add again."
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button
                id="workout-day-exercises-dropdown"
                type="button"
                variant="outline"
                disabled={isSubmitting}
                className="h-auto min-h-10 w-full justify-between font-normal sm:flex-1"
              >
                <div className="flex flex-wrap items-center gap-1 text-left">
                  {pendingExercises.length === 0 ? (
                    <span className="text-muted-foreground">Select exercises...</span>
                  ) : (
                    pendingExercises.map((ex) => (
                      <Badge key={ex.id} variant="secondary" className="gap-1 text-xs">
                        <span>{ex.name}</span>
                        {!isSubmitting ? (
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label={`Remove ${ex.name} from selection`}
                            className="cursor-pointer rounded-xs hover:text-destructive"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleRemovePendingChip(ex.id);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                event.stopPropagation();
                                handleRemovePendingChip(ex.id);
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
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Search Exercise Library..."
                  value={pickerSearch}
                  onValueChange={setPickerSearch}
                />
                <CommandList
                  className="max-h-60 overflow-y-auto"
                  onWheel={(event) => event.stopPropagation()}
                >
                  <CommandEmpty>
                    {exercisesQuery.isLoading ? 'Loading exercises...' : 'No exercises found.'}
                  </CommandEmpty>
                  <CommandGroup>
                    {availableExercises.map((ex) => {
                      const isChecked = pendingIdSet.has(ex.id);
                      return (
                        <CommandItem
                          key={ex.id}
                          value={ex.name}
                          onSelect={() => handleTogglePendingExercise(ex)}
                          className="flex items-center gap-2.5 py-2"
                        >
                          <Checkbox
                            checked={isChecked}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="pointer-events-none shrink-0"
                          />
                          {ex.thumbnailMedia ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={ex.thumbnailMedia.accessUrl}
                              alt={ex.name}
                              className="h-7 w-7 shrink-0 rounded border border-border object-cover"
                            />
                          ) : (
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-muted text-muted-foreground">
                              <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
                            </div>
                          )}
                          <span className="min-w-0 flex-1 truncate font-medium">{ex.name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {ex.defaultDurationSeconds != null
                              ? `${ex.defaultDurationSeconds}s`
                              : '—'}
                          </span>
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
            disabled={isSubmitting || pendingExercises.length === 0}
            onClick={handleAddSelectedExercises}
            className="h-10 shrink-0"
          >
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {addButtonLabel}
          </Button>
        </div>
      </FormField>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">Exercise Sequence</span>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Total Exercises: {totalExercises}</Badge>
            <Badge variant="outline">
              Total Duration: {formatMinutesAndSeconds(totalDurationSeconds)}
            </Badge>
          </div>
        </div>

        {selectedEntries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
            No exercises added yet. Select exercises above and click Add Exercises.
          </div>
        ) : (
          <ul className="space-y-2" aria-label="Selected exercises">
            {selectedEntries.map((entry, index) => {
              const { entryId, exercise } = entry;
              return (
                <li
                  key={entryId}
                  draggable={!isSubmitting}
                  onDragStart={() => {
                    setDraggingIndex(index);
                    setDragOverIndex(index);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (dragOverIndex !== index) {
                      setDragOverIndex(index);
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggingIndex !== null) {
                      moveItem(draggingIndex, index);
                    }
                    setDraggingIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDraggingIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 transition-colors',
                    draggingIndex === index && 'opacity-50',
                    dragOverIndex === index &&
                      draggingIndex !== null &&
                      draggingIndex !== index &&
                      'border-primary bg-muted/40',
                  )}
                >
                  <span
                    className="cursor-grab text-muted-foreground active:cursor-grabbing"
                    title="Drag to reorder"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>

                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                    {index + 1}
                  </span>

                  {exercise.thumbnailMedia ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={exercise.thumbnailMedia.accessUrl}
                      alt={exercise.name}
                      className="h-10 w-10 shrink-0 rounded-md border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
                      <Dumbbell className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{exercise.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Duration:{' '}
                      {exercise.defaultDurationSeconds != null
                        ? `${exercise.defaultDurationSeconds}s (${formatDurationSeconds(exercise.defaultDurationSeconds)})`
                        : '—'}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      disabled={isSubmitting || index === 0}
                      aria-label={`Move ${index + 1}. ${exercise.name} up`}
                      onClick={() => moveItem(index, index - 1)}
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      disabled={isSubmitting || index === selectedEntries.length - 1}
                      aria-label={`Move ${index + 1}. ${exercise.name} down`}
                      onClick={() => moveItem(index, index + 1)}
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      disabled={isSubmitting}
                      aria-label={`Remove ${index + 1}. ${exercise.name}`}
                      onClick={() => handleRemoveEntry(entryId)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </form>
  );
}
