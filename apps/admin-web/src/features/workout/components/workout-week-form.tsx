'use client';

import {
  WORKOUT_ERROR_CODES,
  type WorkoutDaySummaryDto,
  type WorkoutWeekDaySlotInput,
  type WorkoutWeekDetailDto,
} from '@fitness/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, ChevronsUpDown, Coffee, Dumbbell } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { FormError } from '@/components/forms/form-error';
import { TextField } from '@/components/forms/text-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

import { useWorkoutDaysQuery } from '../hooks/use-workout-days';
import { formatMinutesAndSeconds } from '../utils/workout-labels';

const DAY_POSITIONS = [1, 2, 3, 4, 5, 6, 7] as const;

type DaySlotSelection =
  { mode: 'UNSELECTED' } | { mode: 'REST' } | { mode: 'WORKOUT_DAY'; day: WorkoutDaySummaryDto };

const workoutWeekFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Week name is required.')
    .max(160, 'Week name must be at most 160 characters.'),
});

export type WorkoutWeekFormValues = z.infer<typeof workoutWeekFormSchema>;

function buildInitialSlots(initialWeek?: WorkoutWeekDetailDto): Record<number, DaySlotSelection> {
  const map: Record<number, DaySlotSelection> = {
    1: { mode: 'UNSELECTED' },
    2: { mode: 'UNSELECTED' },
    3: { mode: 'UNSELECTED' },
    4: { mode: 'UNSELECTED' },
    5: { mode: 'UNSELECTED' },
    6: { mode: 'UNSELECTED' },
    7: { mode: 'UNSELECTED' },
  };

  if (!initialWeek) return map;

  for (const slot of initialWeek.days) {
    if (slot.isRestDay) {
      map[slot.dayPosition] = { mode: 'REST' };
    } else if (slot.workoutDay) {
      map[slot.dayPosition] = { mode: 'WORKOUT_DAY', day: slot.workoutDay };
    }
  }
  return map;
}

interface WorkoutWeekFormProps {
  formId: string;
  initialWeek?: WorkoutWeekDetailDto;
  isSubmitting: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  onSubmitPayload: (payload: { name: string; days: WorkoutWeekDaySlotInput[] }) => Promise<void>;
}

export function WorkoutWeekForm({
  formId,
  initialWeek,
  isSubmitting,
  onDirtyChange,
  onSubmitPayload,
}: WorkoutWeekFormProps) {
  const [slots, setSlots] = useState<Record<number, DaySlotSelection>>(() =>
    buildInitialSlots(initialWeek),
  );
  const [openRow, setOpenRow] = useState<number | null>(null);
  const [rowSearch, setRowSearch] = useState('');
  const [slotErrors, setSlotErrors] = useState<Record<number, string>>({});

  const daysQuery = useWorkoutDaysQuery({
    page: 1,
    limit: 100,
    sortBy: 'name',
    sortOrder: 'asc',
  });

  const form = useForm<WorkoutWeekFormValues>({
    resolver: zodResolver(workoutWeekFormSchema),
    defaultValues: {
      name: initialWeek?.name ?? '',
    },
  });

  const availableDays = useMemo(() => daysQuery.data?.data ?? [], [daysQuery.data]);
  const liveDayById = useMemo(
    () => new Map(availableDays.map((day) => [day.id, day])),
    [availableDays],
  );

  const resolvedSlots = useMemo(() => {
    const out: Record<number, DaySlotSelection> = {};
    for (const pos of DAY_POSITIONS) {
      const sel = slots[pos] ?? { mode: 'UNSELECTED' };
      if (sel.mode === 'WORKOUT_DAY') {
        out[pos] = { mode: 'WORKOUT_DAY', day: liveDayById.get(sel.day.id) ?? sel.day };
      } else {
        out[pos] = sel;
      }
    }
    return out;
  }, [slots, liveDayById]);

  const initialSerialized = useMemo(() => {
    const base = buildInitialSlots(initialWeek);
    return DAY_POSITIONS.map((pos) => {
      const s = base[pos];
      if (!s || s.mode === 'UNSELECTED') return `${pos}:U`;
      if (s.mode === 'REST') return `${pos}:R`;
      return `${pos}:D:${s.day.id}`;
    }).join('|');
  }, [initialWeek]);

  const currentSerialized = useMemo(
    () =>
      DAY_POSITIONS.map((pos) => {
        const s = slots[pos];
        if (!s || s.mode === 'UNSELECTED') return `${pos}:U`;
        if (s.mode === 'REST') return `${pos}:R`;
        return `${pos}:D:${s.day.id}`;
      }).join('|'),
    [slots],
  );

  const isDirty = form.formState.isDirty || initialSerialized !== currentSerialized;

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
    let workoutDays = 0;
    let restDays = 0;
    let totalExercises = 0;
    let totalDurationSeconds = 0;

    for (const pos of DAY_POSITIONS) {
      const sel = resolvedSlots[pos];
      if (sel?.mode === 'REST') {
        restDays += 1;
      } else if (sel?.mode === 'WORKOUT_DAY') {
        workoutDays += 1;
        totalExercises += sel.day.totalExercises;
        totalDurationSeconds += sel.day.totalDurationSeconds;
      }
    }

    return {
      totalDays: 7,
      workoutDays,
      restDays,
      totalExercises,
      totalDurationSeconds,
    };
  }, [resolvedSlots]);

  const filteredDays = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    if (!q) return availableDays;
    return availableDays.filter((day) => day.name.toLowerCase().includes(q));
  }, [availableDays, rowSearch]);

  const handleSelectRestDay = (pos: number) => {
    setSlots((prev) => ({ ...prev, [pos]: { mode: 'REST' } }));
    setSlotErrors((prev) => {
      if (!prev[pos]) return prev;
      const next = { ...prev };
      delete next[pos];
      return next;
    });
    setOpenRow(null);
    setRowSearch('');
  };

  const handleSelectWorkoutDay = (pos: number, day: WorkoutDaySummaryDto) => {
    setSlots((prev) => ({ ...prev, [pos]: { mode: 'WORKOUT_DAY', day } }));
    setSlotErrors((prev) => {
      if (!prev[pos]) return prev;
      const next = { ...prev };
      delete next[pos];
      return next;
    });
    setOpenRow(null);
    setRowSearch('');
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    const nextSlotErrors: Record<number, string> = {};
    const payloadDays: WorkoutWeekDaySlotInput[] = [];

    for (const pos of DAY_POSITIONS) {
      const sel = resolvedSlots[pos];
      if (!sel || sel.mode === 'UNSELECTED') {
        nextSlotErrors[pos] = `Select a Workout Day or Rest Day for Day ${pos}.`;
      } else if (sel.mode === 'REST') {
        payloadDays.push({
          dayPosition: pos,
          isRestDay: true,
          workoutDayId: null,
        });
      } else {
        payloadDays.push({
          dayPosition: pos,
          isRestDay: false,
          workoutDayId: sel.day.id,
        });
      }
    }

    if (Object.keys(nextSlotErrors).length > 0) {
      setSlotErrors(nextSlotErrors);
      return;
    }

    setSlotErrors({});
    try {
      await onSubmitPayload({
        name: values.name.trim(),
        days: payloadDays,
      });
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.code === WORKOUT_ERROR_CODES.WORKOUT_WEEK_NAME_CONFLICT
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
        label="Week Name"
        required
        placeholder="e.g. Week 1 - Foundation"
        disabled={isSubmitting}
      />

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">7-Day Schedule</span>
          <span className="text-xs text-muted-foreground">
            Select an existing Workout Day or Rest Day for each day.
          </span>
        </div>

        <div className="space-y-2">
          {DAY_POSITIONS.map((pos) => {
            const sel = resolvedSlots[pos] ?? { mode: 'UNSELECTED' };
            const rowError = slotErrors[pos];
            const isOpen = openRow === pos;

            return (
              <div
                key={pos}
                className={cn(
                  'rounded-lg border border-border bg-card p-3 transition-colors',
                  rowError && 'border-destructive',
                )}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="w-20 shrink-0">
                    <span className="text-sm font-semibold text-foreground">Day {pos}</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <Popover
                      open={isOpen}
                      onOpenChange={(next) => {
                        setOpenRow(next ? pos : null);
                        if (!next) setRowSearch('');
                      }}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          id={`workout-week-day-${pos}`}
                          type="button"
                          variant="outline"
                          disabled={isSubmitting}
                          aria-label={`Day ${pos} selection`}
                          className="h-9 w-full justify-between font-normal"
                        >
                          <span
                            className={cn(
                              'truncate',
                              sel.mode === 'UNSELECTED'
                                ? 'text-muted-foreground'
                                : 'text-foreground',
                            )}
                          >
                            {sel.mode === 'UNSELECTED'
                              ? 'Select workout day or Rest Day...'
                              : sel.mode === 'REST'
                                ? 'Rest Day'
                                : sel.day.name}
                          </span>
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-[var(--radix-popover-trigger-width)] p-0"
                        align="start"
                      >
                        <Command shouldFilter={false}>
                          <CommandInput
                            placeholder="Search workout days..."
                            value={rowSearch}
                            onValueChange={setRowSearch}
                          />
                          <CommandList
                            className="max-h-56 overflow-y-auto"
                            onWheel={(event) => event.stopPropagation()}
                          >
                            <CommandEmpty>
                              {daysQuery.isLoading
                                ? 'Loading workout days...'
                                : 'No matching workout days.'}
                            </CommandEmpty>
                            <CommandGroup>
                              <CommandItem
                                value="Rest Day"
                                onSelect={() => handleSelectRestDay(pos)}
                                className="flex items-center gap-2 py-2"
                              >
                                <Check
                                  className={cn(
                                    'h-4 w-4 shrink-0',
                                    sel.mode === 'REST' ? 'opacity-100 text-primary' : 'opacity-0',
                                  )}
                                />
                                <Coffee className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <span className="flex-1 font-medium">Rest Day</span>
                                <span className="text-xs text-muted-foreground">0 exercises</span>
                              </CommandItem>

                              {filteredDays.map((day) => {
                                const isSelected =
                                  sel.mode === 'WORKOUT_DAY' && sel.day.id === day.id;
                                return (
                                  <CommandItem
                                    key={day.id}
                                    value={day.name}
                                    onSelect={() => handleSelectWorkoutDay(pos, day)}
                                    className="flex items-center gap-2 py-2"
                                  >
                                    <Check
                                      className={cn(
                                        'h-4 w-4 shrink-0',
                                        isSelected ? 'opacity-100 text-primary' : 'opacity-0',
                                      )}
                                    />
                                    <Dumbbell className="h-4 w-4 shrink-0 text-muted-foreground" />
                                    <span className="min-w-0 flex-1 truncate font-medium">
                                      {day.name}
                                    </span>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                      {day.totalExercises} {day.totalExercises === 1 ? 'ex' : 'exs'}{' '}
                                      · {formatMinutesAndSeconds(day.totalDurationSeconds)}
                                    </span>
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 sm:w-44 sm:justify-end">
                    {sel.mode === 'REST' ? (
                      <Badge variant="secondary">Rest Day · 0m 0s</Badge>
                    ) : sel.mode === 'WORKOUT_DAY' ? (
                      <Badge variant="outline">
                        {sel.day.totalExercises}{' '}
                        {sel.day.totalExercises === 1 ? 'exercise' : 'exercises'} ·{' '}
                        {formatMinutesAndSeconds(sel.day.totalDurationSeconds)}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not selected</span>
                    )}
                  </div>
                </div>

                {rowError ? <p className="mt-1.5 text-xs text-destructive">{rowError}</p> : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-3.5 sm:grid-cols-5">
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Total Days</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">{summary.totalDays}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Workout Days</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">{summary.workoutDays}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Rest Days</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">{summary.restDays}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Total Exercises</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">{summary.totalExercises}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-muted-foreground">Total Duration</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">
            {formatMinutesAndSeconds(summary.totalDurationSeconds)}
          </p>
        </div>
      </div>
    </form>
  );
}
