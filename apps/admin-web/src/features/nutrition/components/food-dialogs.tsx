'use client';

import { calculateScaledNutrientValue } from '@fitness/contracts';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { useFoodDetailQuery, useFoodMutations } from '../hooks/use-foods';
import { formatNutrientValue } from '../utils/nutrition-labels';
import { FoodForm } from './food-form';

interface FoodFormDialogProps {
  open: boolean;
  foodId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function FoodFormDialog({ open, foodId, onOpenChange }: FoodFormDialogProps) {
  const isEditing = Boolean(foodId);
  const formId = useId();
  const detailQuery = useFoodDetailQuery(open && foodId ? foodId : '');
  const mutations = useFoodMutations();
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
            <DialogTitle>{isEditing ? 'Edit Food' : 'Create Food'}</DialogTitle>
            <DialogDescription>
              {isEditing && detailQuery.data
                ? `Update "${detailQuery.data.name}" base quantity and nutritional values.`
                : 'Add a reusable food item with dynamic nutrient values from your Nutrients list.'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {isEditing && detailQuery.isLoading ? (
              <LoadingState rows={6} />
            ) : isEditing && (detailQuery.isError || !detailQuery.data) ? (
              <ErrorState
                title="Unable to load food item"
                description={
                  detailQuery.error
                    ? getApiErrorMessage(detailQuery.error)
                    : 'Food item could not be found.'
                }
                onRetry={() => void detailQuery.refetch()}
              />
            ) : open ? (
              <FoodForm
                key={`${foodId ?? 'create'}-${detailQuery.dataUpdatedAt}`}
                formId={formId}
                initialFood={isEditing ? detailQuery.data : undefined}
                isSubmitting={isSubmitting}
                onDirtyChange={setIsDirty}
                onSubmitPayload={async (payload) => {
                  if (isEditing && foodId) {
                    await mutations.update.mutateAsync({ id: foodId, body: payload });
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
                  'Create Food'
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

interface FoodDetailDialogProps {
  open: boolean;
  foodId: string | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (foodId: string) => void;
}

export function FoodDetailDialog({ open, foodId, onOpenChange, onEdit }: FoodDetailDialogProps) {
  const detailQuery = useFoodDetailQuery(open && foodId ? foodId : '');
  const food = detailQuery.data;

  const [quantityOverride, setQuantityOverride] = useState<{
    foodId: string;
    value: string;
  } | null>(null);

  const previewQuantityInput =
    food && quantityOverride?.foodId === food.id
      ? quantityOverride.value
      : food
        ? String(food.baseQuantityGrams)
        : '100';

  const parsedSelectedQty = Number(previewQuantityInput);
  const effectiveQty =
    food && Number.isFinite(parsedSelectedQty) && parsedSelectedQty > 0
      ? parsedSelectedQty
      : (food?.baseQuantityGrams ?? 100);

  return (
    <Dialog open={open && Boolean(foodId)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[680px]">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 pr-12">
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>{food ? food.name : 'Food Details'}</DialogTitle>
            {food ? <Badge variant="secondary">{food.baseQuantityGrams} g base</Badge> : null}
          </div>
          <DialogDescription>
            Recorded nutritional profile and quantity-scaled calculation.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailQuery.isLoading ? (
            <LoadingState rows={6} />
          ) : detailQuery.isError || !food ? (
            <ErrorState
              title="Unable to load food item"
              description={
                detailQuery.error
                  ? getApiErrorMessage(detailQuery.error)
                  : 'Food item could not be found.'
              }
              onRetry={() => void detailQuery.refetch()}
            />
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Base Quantity</p>
                  <p className="mt-0.5 text-base font-semibold text-foreground">
                    {food.baseQuantityGrams} g
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Recorded Nutrients
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-foreground">
                    {food.nutrientValues.length}
                  </p>
                </div>
              </div>

              {food.description ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Description</p>
                  <p className="whitespace-pre-line rounded-lg border border-border bg-card p-3.5 text-sm text-foreground">
                    {food.description}
                  </p>
                </div>
              ) : null}

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold text-foreground">
                    Nutritional Values ({effectiveQty} g)
                  </h4>
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="preview-food-quantity"
                      className="text-xs text-muted-foreground"
                    >
                      Calculate for (g):
                    </Label>
                    <Input
                      id="preview-food-quantity"
                      type="number"
                      min={0.01}
                      step="any"
                      className="h-8 w-24 text-sm"
                      value={previewQuantityInput}
                      onChange={(event) =>
                        setQuantityOverride({ foodId: food.id, value: event.target.value })
                      }
                    />
                  </div>
                </div>

                {food.nutrientValues.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    No nutritional values recorded for this food item yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {food.nutrientValues.map((item) => {
                      const scaledValue = calculateScaledNutrientValue(
                        item.value,
                        effectiveQty,
                        food.baseQuantityGrams,
                      );
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5"
                        >
                          <span className="text-sm font-medium text-foreground">
                            {item.nutrientName}
                          </span>
                          <Badge variant="outline">
                            {formatNutrientValue(scaledValue, item.unit)}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 justify-between gap-2 border-t border-border bg-muted/20 px-6 py-4 sm:justify-between">
          {food ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                onEdit(food.id);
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
