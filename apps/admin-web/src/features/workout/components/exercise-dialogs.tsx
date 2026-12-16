'use client';

import { Edit, Loader2, Play } from 'lucide-react';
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

import { useExerciseDetailQuery, useExerciseMutations } from '../hooks/use-workout-exercises';
import { formatDurationSeconds } from '../utils/workout-labels';
import { ExerciseForm } from './exercise-form';

interface ExerciseFormDialogProps {
  open: boolean;
  exerciseId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function ExerciseFormDialog({ open, exerciseId, onOpenChange }: ExerciseFormDialogProps) {
  const isEditing = Boolean(exerciseId);
  const formId = useId();
  const detailQuery = useExerciseDetailQuery(open && exerciseId ? exerciseId : '');
  const mutations = useExerciseMutations();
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
          className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[760px]"
          onInteractOutside={(event) => {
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
            <DialogTitle>{isEditing ? 'Edit Exercise' : 'Create Exercise'}</DialogTitle>
            <DialogDescription>
              {isEditing && detailQuery.data
                ? `Update "${detailQuery.data.name}" details and media.`
                : 'Add a reusable exercise to your Exercise Library.'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {isEditing && detailQuery.isLoading ? (
              <LoadingState rows={5} />
            ) : isEditing && (detailQuery.isError || !detailQuery.data) ? (
              <ErrorState
                title="Unable to load exercise"
                description={
                  detailQuery.error
                    ? getApiErrorMessage(detailQuery.error)
                    : 'Exercise could not be found.'
                }
                onRetry={() => void detailQuery.refetch()}
              />
            ) : open ? (
              <ExerciseForm
                key={`${exerciseId ?? 'create'}-${detailQuery.dataUpdatedAt}`}
                formId={formId}
                initialExercise={isEditing ? detailQuery.data : undefined}
                isSubmitting={isSubmitting}
                onDirtyChange={setIsDirty}
                onSubmitCreate={async (payload) => {
                  await mutations.create.mutateAsync(payload);
                  closeCleanly();
                }}
                onSubmitUpdate={async (payload) => {
                  if (!exerciseId) return;
                  await mutations.update.mutateAsync({ id: exerciseId, body: payload });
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
                  'Create Exercise'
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

interface ExerciseDetailDialogProps {
  open: boolean;
  exerciseId: string | null;
  onOpenChange: (open: boolean) => void;
  onEdit?: (exerciseId: string) => void;
}

export function ExerciseDetailDialog({
  open,
  exerciseId,
  onOpenChange,
  onEdit,
}: ExerciseDetailDialogProps) {
  const detailQuery = useExerciseDetailQuery(open && exerciseId ? exerciseId : '');
  const ex = detailQuery.data;

  const focusAreasText =
    ex?.focusAreas ??
    ex?.targetMusclesLabel ??
    (ex && ex.muscleGroups.length > 0 ? ex.muscleGroups.map((m) => m.name).join(', ') : null);

  const instructionsText =
    ex?.howToPerform ??
    (ex && ex.instructions.length > 0
      ? ex.instructions
          .map((s) => (s.title ? `${s.title}: ${s.description}` : s.description))
          .join('\n')
      : null);

  const commonMistakesText = ex?.commonMistakes ?? ex?.safetyNotes ?? null;

  return (
    <Dialog open={open && Boolean(exerciseId)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[760px]">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 pr-12">
          <div className="flex flex-wrap items-center gap-2.5">
            <DialogTitle>{ex ? ex.name : 'Exercise Details'}</DialogTitle>
            {ex?.defaultDurationSeconds != null ? (
              <Badge variant="secondary">{formatDurationSeconds(ex.defaultDurationSeconds)}</Badge>
            ) : null}
          </div>
          <DialogDescription>
            {focusAreasText
              ? `Focus Areas: ${focusAreasText}`
              : 'Exercise demonstration and guide.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailQuery.isLoading ? (
            <LoadingState rows={5} />
          ) : detailQuery.isError || !ex ? (
            <ErrorState
              title="Unable to load exercise"
              description={
                detailQuery.error
                  ? getApiErrorMessage(detailQuery.error)
                  : 'Exercise could not be found.'
              }
              onRetry={() => void detailQuery.refetch()}
            />
          ) : (
            <div className="space-y-5">
              {ex.thumbnailMedia || ex.videoMedia ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {ex.thumbnailMedia ? (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground">
                        Exercise Image / GIF
                      </p>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ex.thumbnailMedia.accessUrl}
                        alt={ex.name}
                        className="h-52 w-full rounded-lg border border-border object-cover"
                      />
                    </div>
                  ) : null}

                  {ex.videoMedia ? (
                    <div className="space-y-1.5">
                      <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Demonstration Video
                      </p>
                      <video
                        src={ex.videoMedia.accessUrl}
                        controls
                        className="h-52 w-full rounded-lg border border-border bg-black object-contain"
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Duration</p>
                  <p className="mt-0.5 text-sm font-medium text-foreground">
                    {ex.defaultDurationSeconds != null
                      ? `${ex.defaultDurationSeconds} seconds (${formatDurationSeconds(ex.defaultDurationSeconds)})`
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Focus Areas</p>
                  <p className="mt-0.5 text-sm font-medium text-foreground">
                    {focusAreasText ?? '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-sm font-semibold text-foreground">Instructions</h4>
                {instructionsText ? (
                  <p className="whitespace-pre-line rounded-lg border border-border bg-card p-3.5 text-sm leading-relaxed text-foreground">
                    {instructionsText}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">No instructions added yet.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <h4 className="text-sm font-semibold text-foreground">Common Mistakes</h4>
                {commonMistakesText ? (
                  <p className="whitespace-pre-line rounded-lg border border-border bg-card p-3.5 text-sm leading-relaxed text-foreground">
                    {commonMistakesText}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">No common mistakes listed.</p>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 justify-between gap-2 border-t border-border bg-muted/20 px-6 py-4 sm:justify-between">
          {ex && onEdit ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                onEdit(ex.id);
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
  );
}
