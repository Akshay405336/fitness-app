'use client';

import { Loader2 } from 'lucide-react';
import { useId, useState } from 'react';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { UnsavedChangesDialog } from '@/components/feedback/unsaved-changes-dialog';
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

import {
  useWorkoutPackageDetailQuery,
  useWorkoutPackageMutations,
} from '../hooks/use-workout-packages';
import { PackageForm } from './package-form';

interface PackageFormDialogProps {
  open: boolean;
  packageId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function PackageFormDialog({ open, packageId, onOpenChange }: PackageFormDialogProps) {
  const isEditing = Boolean(packageId);
  const formId = useId();
  const detailQuery = useWorkoutPackageDetailQuery(open && packageId ? packageId : '');
  const mutations = useWorkoutPackageMutations(packageId ?? undefined);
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
          className="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[820px]"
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
            <DialogTitle>
              {isEditing ? 'Edit Workout Package' : 'Create Workout Package'}
            </DialogTitle>
            <DialogDescription>
              {isEditing && detailQuery.data
                ? `Update "${detailQuery.data.name}" details, cover image, or ordered workout weeks.`
                : 'Combine reusable Workout Weeks into an ordered multi-week workout package.'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {isEditing && detailQuery.isLoading ? (
              <LoadingState rows={6} />
            ) : isEditing && (detailQuery.isError || !detailQuery.data) ? (
              <ErrorState
                title="Unable to load workout package"
                description={
                  detailQuery.error
                    ? getApiErrorMessage(detailQuery.error)
                    : 'Workout package could not be found.'
                }
                onRetry={() => void detailQuery.refetch()}
              />
            ) : open ? (
              <PackageForm
                key={`${packageId ?? 'create'}-${detailQuery.dataUpdatedAt}`}
                formId={formId}
                initialPackage={isEditing ? detailQuery.data : undefined}
                isSubmitting={isSubmitting}
                onDirtyChange={setIsDirty}
                onSubmitPayload={async (payload) => {
                  if (isEditing && packageId) {
                    await mutations.update.mutateAsync({ id: packageId, body: payload });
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
                  'Create Package'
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
