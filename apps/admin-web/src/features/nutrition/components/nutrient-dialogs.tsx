'use client';

import { Edit, Loader2 } from 'lucide-react';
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

import { useNutrientDetailQuery, useNutrientMutations } from '../hooks/use-nutrients';
import { NUTRIENT_UNIT_LABELS, NUTRIENT_UNIT_SHORT_LABELS } from '../utils/nutrition-labels';
import { NutrientForm } from './nutrient-form';

interface NutrientFormDialogProps {
  open: boolean;
  nutrientId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function NutrientFormDialog({ open, nutrientId, onOpenChange }: NutrientFormDialogProps) {
  const isEditing = Boolean(nutrientId);
  const formId = useId();
  const detailQuery = useNutrientDetailQuery(open && nutrientId ? nutrientId : '');
  const mutations = useNutrientMutations();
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
          className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[500px]"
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
            <DialogTitle>{isEditing ? 'Edit Nutrient' : 'Create Nutrient'}</DialogTitle>
            <DialogDescription>
              {isEditing && detailQuery.data
                ? `Update "${detailQuery.data.name}" measurement unit or description.`
                : 'Define a reusable nutrient and unit for the Food Library.'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {isEditing && detailQuery.isLoading ? (
              <LoadingState rows={4} />
            ) : isEditing && (detailQuery.isError || !detailQuery.data) ? (
              <ErrorState
                title="Unable to load nutrient"
                description={
                  detailQuery.error
                    ? getApiErrorMessage(detailQuery.error)
                    : 'Nutrient could not be found.'
                }
                onRetry={() => void detailQuery.refetch()}
              />
            ) : open ? (
              <NutrientForm
                key={`${nutrientId ?? 'create'}-${detailQuery.dataUpdatedAt}`}
                formId={formId}
                initialNutrient={isEditing ? detailQuery.data : undefined}
                isSubmitting={isSubmitting}
                onDirtyChange={setIsDirty}
                onSubmitPayload={async (payload) => {
                  if (isEditing && nutrientId) {
                    await mutations.update.mutateAsync({ id: nutrientId, body: payload });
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
                  'Create Nutrient'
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

interface NutrientDetailDialogProps {
  open: boolean;
  nutrientId: string | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (nutrientId: string) => void;
}

export function NutrientDetailDialog({
  open,
  nutrientId,
  onOpenChange,
  onEdit,
}: NutrientDetailDialogProps) {
  const detailQuery = useNutrientDetailQuery(open && nutrientId ? nutrientId : '');
  const nutrient = detailQuery.data;

  return (
    <Dialog open={open && Boolean(nutrientId)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[500px]">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 pr-12">
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>{nutrient ? nutrient.name : 'Nutrient Details'}</DialogTitle>
            {nutrient ? (
              <Badge variant="secondary">{NUTRIENT_UNIT_SHORT_LABELS[nutrient.unit]}</Badge>
            ) : null}
          </div>
          <DialogDescription>Reusable nutrient configuration and usage.</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailQuery.isLoading ? (
            <LoadingState rows={4} />
          ) : detailQuery.isError || !nutrient ? (
            <ErrorState
              title="Unable to load nutrient"
              description={
                detailQuery.error
                  ? getApiErrorMessage(detailQuery.error)
                  : 'Nutrient could not be found.'
              }
              onRetry={() => void detailQuery.refetch()}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-4">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Unit</p>
                  <p className="mt-0.5 text-sm font-medium text-foreground">
                    {NUTRIENT_UNIT_LABELS[nutrient.unit]}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Referenced Foods</p>
                  <p className="mt-0.5 text-sm font-medium text-foreground">
                    {nutrient.referencedFoodCount}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Description</p>
                <p className="whitespace-pre-line rounded-lg border border-border bg-card p-3.5 text-sm text-foreground">
                  {nutrient.description ?? 'No description provided.'}
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 justify-between gap-2 border-t border-border bg-muted/20 px-6 py-4 sm:justify-between">
          {nutrient ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                onEdit(nutrient.id);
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
