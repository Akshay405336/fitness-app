'use client';

import { Coffee, Dumbbell, Edit, Loader2 } from 'lucide-react';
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

import { useWorkoutWeekDetailQuery, useWorkoutWeekMutations } from '../hooks/use-workout-weeks';
import { formatMinutesAndSeconds } from '../utils/workout-labels';
import { WorkoutDayDetailDialog, WorkoutDayFormDialog } from './workout-day-dialogs';
import { WorkoutWeekForm } from './workout-week-form';

interface WorkoutWeekFormDialogProps {
  open: boolean;
  weekId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function WorkoutWeekFormDialog({ open, weekId, onOpenChange }: WorkoutWeekFormDialogProps) {
  const isEditing = Boolean(weekId);
  const formId = useId();
  const detailQuery = useWorkoutWeekDetailQuery(open && weekId ? weekId : '');
  const mutations = useWorkoutWeekMutations();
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
          className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[740px]"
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
            <DialogTitle>{isEditing ? 'Edit Workout Week' : 'Create Workout Week'}</DialogTitle>
            <DialogDescription>
              {isEditing && detailQuery.data
                ? `Update "${detailQuery.data.name}" and its 7-day Workout Day schedule.`
                : 'Configure a 7-day workout week by assigning Workout Days or Rest Days.'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {isEditing && detailQuery.isLoading ? (
              <LoadingState rows={7} />
            ) : isEditing && (detailQuery.isError || !detailQuery.data) ? (
              <ErrorState
                title="Unable to load workout week"
                description={
                  detailQuery.error
                    ? getApiErrorMessage(detailQuery.error)
                    : 'Workout week could not be found.'
                }
                onRetry={() => void detailQuery.refetch()}
              />
            ) : open ? (
              <WorkoutWeekForm
                key={weekId ?? 'create'}
                formId={formId}
                initialWeek={isEditing ? detailQuery.data : undefined}
                isSubmitting={isSubmitting}
                onDirtyChange={setIsDirty}
                onSubmitPayload={async (payload) => {
                  if (isEditing && weekId) {
                    await mutations.update.mutateAsync({ id: weekId, body: payload });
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
                  'Create Workout Week'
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

interface WorkoutWeekDetailDialogProps {
  open: boolean;
  weekId: string | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (weekId: string) => void;
}

export function WorkoutWeekDetailDialog({
  open,
  weekId,
  onOpenChange,
  onEdit,
}: WorkoutWeekDetailDialogProps) {
  const detailQuery = useWorkoutWeekDetailQuery(open && weekId ? weekId : '');
  const week = detailQuery.data;

  const [selectedDayId, setSelectedDayId] = useState<string | null>(null);
  const [editDayId, setEditDayId] = useState<string | null>(null);

  return (
    <>
      <Dialog open={open && Boolean(weekId)} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[740px]">
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4 pr-12">
            <div className="flex flex-wrap items-center gap-2.5">
              <DialogTitle>{week ? week.name : 'Workout Week Details'}</DialogTitle>
              {week ? (
                <Badge variant="secondary">
                  {week.totalWorkoutDays} Workout / {week.totalRestDays} Rest ·{' '}
                  {formatMinutesAndSeconds(week.totalDurationSeconds)}
                </Badge>
              ) : null}
            </div>
            <DialogDescription>
              Click any assigned workout day below to inspect its ordered exercises and durations.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {detailQuery.isLoading ? (
              <LoadingState rows={7} />
            ) : detailQuery.isError || !week ? (
              <ErrorState
                title="Unable to load workout week"
                description={
                  detailQuery.error
                    ? getApiErrorMessage(detailQuery.error)
                    : 'Workout week could not be found.'
                }
                onRetry={() => void detailQuery.refetch()}
              />
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-5">
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Total Days</p>
                    <p className="mt-0.5 text-base font-semibold text-foreground">
                      {week.totalDays}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Workout Days</p>
                    <p className="mt-0.5 text-base font-semibold text-foreground">
                      {week.totalWorkoutDays}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Rest Days</p>
                    <p className="mt-0.5 text-base font-semibold text-foreground">
                      {week.totalRestDays}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Total Exercises</p>
                    <p className="mt-0.5 text-base font-semibold text-foreground">
                      {week.totalExercises}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">Total Duration</p>
                    <p className="mt-0.5 text-base font-semibold text-foreground">
                      {formatMinutesAndSeconds(week.totalDurationSeconds)}
                    </p>
                  </div>
                </div>

                <ol className="space-y-2" aria-label="Workout week 7-day schedule">
                  {week.days.map((slot) => (
                    <li key={slot.id}>
                      {slot.isRestDay || !slot.workoutDay ? (
                        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="w-14 shrink-0 text-sm font-semibold text-foreground">
                              Day {slot.dayPosition}
                            </span>
                            <Coffee className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                            <span className="text-sm font-medium text-muted-foreground">
                              Rest Day
                            </span>
                          </div>
                          <Badge variant="secondary">0 exercises · 0m 0s</Badge>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedDayId(slot.workoutDay!.id)}
                          className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="w-14 shrink-0 text-sm font-semibold text-foreground">
                              Day {slot.dayPosition}
                            </span>
                            <Dumbbell
                              className="h-4 w-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span className="truncate text-sm font-medium text-foreground">
                              {slot.workoutDay.name}
                            </span>
                          </div>
                          <Badge variant="outline" className="shrink-0">
                            {slot.workoutDay.totalExercises}{' '}
                            {slot.workoutDay.totalExercises === 1 ? 'exercise' : 'exercises'} ·{' '}
                            {formatMinutesAndSeconds(slot.workoutDay.totalDurationSeconds)}
                          </Badge>
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0 justify-between gap-2 border-t border-border bg-muted/20 px-6 py-4 sm:justify-between">
            {week ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  onEdit(week.id);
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

      <WorkoutDayDetailDialog
        open={Boolean(selectedDayId)}
        dayId={selectedDayId}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedDayId(null);
        }}
        onEdit={(dId) => {
          setSelectedDayId(null);
          setEditDayId(dId);
        }}
      />

      <WorkoutDayFormDialog
        open={Boolean(editDayId)}
        dayId={editDayId}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setEditDayId(null);
        }}
      />
    </>
  );
}
