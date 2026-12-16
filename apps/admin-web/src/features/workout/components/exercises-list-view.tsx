'use client';

import { type ExerciseSummaryDto, WORKOUT_ERROR_CODES } from '@fitness/contracts';
import { type ColumnDef, type SortingState } from '@tanstack/react-table';
import { AlertTriangle, Dumbbell, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ActionMenu } from '@/components/common/action-menu';
import { ConfirmationDialog } from '@/components/common/confirmation-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { useExerciseMutations, useExercisesQuery } from '../hooks/use-workout-exercises';
import {
  formatDurationSeconds,
  formatReferenceUsage,
  resolveConfirmActionErrorMessage,
} from '../utils/workout-labels';
import { ExerciseDetailDialog, ExerciseFormDialog } from './exercise-dialogs';

export function ExercisesListView() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'updatedAt', desc: true }]);

  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<ExerciseSummaryDto | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeSort = sorting[0];
  const sortBy = (activeSort?.id === 'name' ? 'name' : 'updatedAt') as 'name' | 'updatedAt';
  const sortOrder = activeSort?.desc === false ? 'asc' : 'desc';

  const query = useExercisesQuery({
    page,
    limit,
    search: search.trim() || undefined,
    sortBy,
    sortOrder,
  });

  const mutations = useExerciseMutations();

  const columns = useMemo<ColumnDef<ExerciseSummaryDto>[]>(
    () => [
      {
        id: 'thumbnail',
        header: 'Exercise Image',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return item.thumbnailMedia ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.thumbnailMedia.accessUrl}
              alt={item.name}
              className="h-11 w-11 rounded-md border border-border object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
              <Dumbbell className="h-4 w-4" aria-hidden="true" />
            </div>
          );
        },
      },
      {
        accessorKey: 'name',
        header: 'Exercise Name',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <button
              type="button"
              onClick={() => setViewingId(item.id)}
              className="text-left font-medium text-foreground transition-colors hover:text-primary hover:underline"
            >
              {item.name}
            </button>
          );
        },
      },
      {
        id: 'duration',
        header: 'Duration',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-foreground">
            {row.original.defaultDurationSeconds != null
              ? formatDurationSeconds(row.original.defaultDurationSeconds)
              : '—'}
          </span>
        ),
      },
      {
        id: 'focusAreas',
        header: 'Focus Areas',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const label =
            item.focusAreas ??
            item.targetMusclesLabel ??
            (item.muscleGroups.length > 0 ? item.muscleGroups.map((m) => m.name).join(', ') : null);
          return <span className="text-sm text-muted-foreground">{label ?? '—'}</span>;
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const items = [
            {
              id: 'view',
              label: 'View',
              onClick: () => setViewingId(item.id),
            },
            {
              id: 'edit',
              label: 'Edit',
              onClick: () => {
                setEditingId(item.id);
                setFormDialogOpen(true);
              },
            },
            {
              id: 'delete',
              label: 'Delete',
              destructive: true,
              separatorBefore: true,
              onClick: () => {
                setDeleteError(null);
                setDeletingItem(item);
              },
            },
          ];

          return (
            <div className="flex justify-end">
              <ActionMenu items={items} ariaLabel={`Actions for ${item.name}`} />
            </div>
          );
        },
      },
    ],
    [],
  );

  const handleConfirmDelete = async () => {
    if (!deletingItem || mutations.remove.isPending) return;
    setDeleteError(null);
    try {
      await mutations.remove.mutateAsync(deletingItem.id);
      if ((query.data?.data.length ?? 0) <= 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
      setDeletingItem(null);
      setDeleteError(null);
    } catch (error) {
      setDeleteError(
        resolveConfirmActionErrorMessage({
          error,
          actionLabel: 'delete',
          itemName: deletingItem.name,
          inUseCode: WORKOUT_ERROR_CODES.EXERCISE_IN_USE,
          usageText: formatReferenceUsage({ packageCount: deletingItem.packageUsageCount }),
        }),
      );
    }
  };

  const confirmDeleteUsage = deletingItem
    ? formatReferenceUsage({ packageCount: deletingItem.packageUsageCount })
    : '';

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        title="Exercise Library"
        description="Manage individual reusable exercises with duration, focus areas, instructions, common mistakes, and media."
        actions={
          <Button
            onClick={() => {
              setEditingId(null);
              setFormDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add Exercise
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={query.data?.data ?? []}
        meta={query.data?.meta}
        isLoading={query.isLoading}
        isError={query.isError}
        errorMessage={query.error ? getApiErrorMessage(query.error) : undefined}
        onRetry={() => void query.refetch()}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search by exercise name..."
        sorting={sorting}
        onSortingChange={setSorting}
        onPageChange={setPage}
        onPageSizeChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        emptyTitle="No exercises found"
        emptyDescription="Click Add Exercise to create your first exercise."
      />

      <ExerciseFormDialog
        open={formDialogOpen}
        exerciseId={editingId}
        onOpenChange={(open) => {
          setFormDialogOpen(open);
          if (!open) setEditingId(null);
        }}
      />

      <ExerciseDetailDialog
        open={Boolean(viewingId)}
        exerciseId={viewingId}
        onOpenChange={(open) => {
          if (!open) setViewingId(null);
        }}
        onEdit={(id) => {
          setEditingId(id);
          setFormDialogOpen(true);
        }}
      />

      <ConfirmationDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingItem(null);
            setDeleteError(null);
          }
        }}
        title="Delete Exercise"
        description={`Are you sure you want to delete "${deletingItem?.name}"? This action cannot be undone.`}
        warningNote={
          confirmDeleteUsage ? (
            <Alert className="border-amber-500/40 bg-warning-surface/60 text-foreground">
              <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
              <AlertDescription className="text-xs">
                Currently referenced by {confirmDeleteUsage}. Deletion is blocked until references
                are removed.
              </AlertDescription>
            </Alert>
          ) : undefined
        }
        errorMessage={deleteError}
        confirmLabel="Delete"
        destructive
        isLoading={mutations.remove.isPending}
        onConfirm={() => void handleConfirmDelete()}
      />
    </PageContainer>
  );
}
