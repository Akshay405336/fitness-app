'use client';

import { Dumbbell, Edit, Loader2 } from 'lucide-react';
import { useId, useState } from 'react';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { UnsavedChangesDialog } from '@/components/feedback/unsaved-changes-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { useWorkoutDayDetailQuery, useWorkoutDayMutations } from '../hooks/use-workout-days';
import { formatDurationSeconds, formatMinutesAndSeconds } from '../utils/workout-labels';
import { ExerciseDetailDialog, ExerciseFormDialog } from './exercise-dialogs';
import { WorkoutDayForm } from './workout-day-form';

interface WorkoutDayFormDialogProps {
  open: boolean;
  dayId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function WorkoutDayFormDialog({ open, dayId, onOpenChange }: WorkoutDayFormDialogProps) {
  const isEditing = Boolean(dayId);
  const formId = useId();
  const detailQuery = useWorkoutDayDetailQuery(open && dayId ? dayId : '');
  const mutations = useWorkoutDayMutations();
  const isSubmitting = mutations.create.isPending || mutations.update.isPending;

  const [isDirty, setIsDirty] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const closeCleanly = () => {
    setDiscardOpen(false);
    setIsDirty(false);
    onOpenChange(false);
  };

  const attemptClose = () => {
    if (isSubmitting) return;
    if (isDirty) {
      setDiscardOpen(true);
      return;
    }
    closeCleanly();
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      attemptClose();
    } else {
      setDiscardOpen(false);
      setIsDirty(false);
      onOpenChange(true);
    }
  };

  const formReady = !isEditing || Boolean(detailQuery.data);

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[700px]"
          onInteractOutside={(event) => {
            if ((event.target as Element | null)?.closest('[data-slot="popover-content"]')) {
              event.preventDefault();
              return;
            }
            if (isSubmitting || isDirty) {
              event.preventDefault();
              if (!isSubmitting && isDirty) {
                setDiscardOpen(true);
              }
            }
          }}
          onEscapeKeyDown={(event) => {
            if (isSubmitting || isDirty) {
              event.preventDefault();
              if (!isSubmitting && isDirty) {
                setDiscardOpen(true);
              }
            }
          }}
        >
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
            <DialogTitle>{isEditing ? 'Edit Workout Day' : 'Create Workout Day'}</DialogTitle>
            <DialogDescription>
              {isEditing && detailQuery.data
                ? `Update "${detailQuery.data.name}" and its ordered Exercise Library selections.`
                : 'Build a workout day by selecting and ordering exercises from the Exercise Library.'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {isEditing && detailQuery.isLoading ? (
              <LoadingState rows={5} />
            ) : isEditing && (detailQuery.isError || !detailQuery.data) ? (
              <ErrorState
                title="Unable to load workout day"
                description={
                  detailQuery.error
                    ? getApiErrorMessage(detailQuery.error)
                    : 'Workout day could not be found.'
                }
                onRetry={() => void detailQuery.refetch()}
              />
            ) : open ? (
              <WorkoutDayForm
                key={dayId ?? 'create'}
                formId={formId}
                initialDay={isEditing ? detailQuery.data : undefined}
                isSubmitting={isSubmitting}
                onDirtyChange={setIsDirty}
                onSubmitPayload={async (payload) => {
                  if (isEditing && dayId) {
                    await mutations.update.mutateAsync({ id: dayId, body: payload });
                  } else {
                    await mutations.create.mutateAsync(payload);
                  }
                  closeCleanly();
                }}
              />
            ) : null}
          </div>

          <DialogFooter className="shrink-0 border-t border-border bg-muted/20 px-6 py-4">
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={attemptClose}>
              Cancel
            </Button>
            {formReady ? (
              <Button type="submit" form={formId} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    {isEditing ? 'Saving...' : 'Creating...'}
                  </>
                ) : isEditing ? (
                  'Save Changes'
                ) : (
                  'Create Workout Day'
                )}
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UnsavedChangesDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        onDiscard={() => {
          setDiscardOpen(false);
          setIsDirty(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}

interface WorkoutDayDetailDialogProps {
  open: boolean;
  dayId: string | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (dayId: string) => void;
}

export function WorkoutDayDetailDialog({
  open,
  dayId,
  onOpenChange,
  onEdit,
}: WorkoutDayDetailDialogProps) {
  const detailQuery = useWorkoutDayDetailQuery(open && dayId ? dayId : '');
  const day = detailQuery.data;

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [editExerciseId, setEditExerciseId] = useState<string | null>(null);

  return (
    <>
      <Dialog open={open && Boolean(dayId)} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[700px]">
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4 pr-12">
            <div className="flex flex-wrap items-center gap-2.5">
              <DialogTitle>{day ? day.name : 'Workout Day Details'}</DialogTitle>
              {day ? (
                <Badge variant="secondary">
                  {day.totalExercises} {day.totalExercises === 1 ? 'Exercise' : 'Exercises'} ·{' '}
                  {formatMinutesAndSeconds(day.totalDurationSeconds)}
                </Badge>
              ) : null}
            </div>
            <DialogDescription>
              Click any exercise below to inspect its Exercise Library details.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {detailQuery.isLoading ? (
              <LoadingState rows={5} />
            ) : detailQuery.isError || !day ? (
              <ErrorState
                title="Unable to load workout day"
                description={
                  detailQuery.error
                    ? getApiErrorMessage(detailQuery.error)
                    : 'Workout day could not be found.'
                }
                onRetry={() => void detailQuery.refetch()}
              />
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-muted/20 p-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Total Exercises</p>
                    <p className="mt-0.5 text-base font-semibold text-foreground">
                      {day.totalExercises}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Total Duration</p>
                    <p className="mt-0.5 text-base font-semibold text-foreground">
                      {formatMinutesAndSeconds(day.totalDurationSeconds)}
                    </p>
                  </div>
                </div>

                {day.exercises.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No exercises are assigned to this workout day.
                  </p>
                ) : (
                  <ol className="space-y-2" aria-label="Workout day exercises">
                    {day.exercises.map((item) => {
                      const ex = item.exercise;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedExerciseId(ex.id)}
                            className="flex w-full items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                              {item.sortOrder}
                            </span>

                            {ex.thumbnailMedia ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={ex.thumbnailMedia.accessUrl}
                                alt={ex.name}
                                className="h-10 w-10 shrink-0 rounded-md border border-border object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
                                <Dumbbell className="h-4 w-4" aria-hidden="true" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-foreground">
                                {ex.name}
                              </p>
                              {ex.focusAreas ? (
                                <p className="truncate text-xs text-muted-foreground">
                                  {ex.focusAreas}
                                </p>
                              ) : null}
                            </div>

                            <Badge variant="outline" className="shrink-0">
                              {ex.defaultDurationSeconds != null
                                ? `${ex.defaultDurationSeconds}s (${formatDurationSeconds(ex.defaultDurationSeconds)})`
                                : '—'}
                            </Badge>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0 justify-between gap-2 border-t border-border bg-muted/20 px-6 py-4 sm:justify-between">
            {day ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  onEdit(day.id);
                }}
              >
                <Edit className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Edit
              </Button>
            ) : (
              <div />
            )}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ExerciseDetailDialog
        open={Boolean(selectedExerciseId)}
        exerciseId={selectedExerciseId}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedExerciseId(null);
        }}
        onEdit={(exId) => {
          setSelectedExerciseId(null);
          setEditExerciseId(exId);
        }}
      />

      <ExerciseFormDialog
        open={Boolean(editExerciseId)}
        exerciseId={editExerciseId}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setEditExerciseId(null);
        }}
      />
    </>
  );
}
