'use client';

import { type WorkoutWeekSummaryDto } from '@fitness/contracts';
import { type ColumnDef, type SortingState } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ActionMenu } from '@/components/common/action-menu';
import { ConfirmationDialog } from '@/components/common/confirmation-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { useWorkoutWeekMutations, useWorkoutWeeksQuery } from '../hooks/use-workout-weeks';
import { formatMinutesAndSeconds } from '../utils/workout-labels';
import { WorkoutWeekDetailDialog, WorkoutWeekFormDialog } from './workout-week-dialogs';

export function WorkoutWeeksListView() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'updatedAt', desc: true }]);

  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<WorkoutWeekSummaryDto | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeSort = sorting[0];
  const sortBy = (activeSort?.id === 'name' ? 'name' : 'updatedAt') as 'name' | 'updatedAt';
  const sortOrder = activeSort?.desc === false ? 'asc' : 'desc';

  const query = useWorkoutWeeksQuery({
    page,
    limit,
    search: search.trim() || undefined,
    sortBy,
    sortOrder,
  });

  const mutations = useWorkoutWeekMutations();

  const columns = useMemo<ColumnDef<WorkoutWeekSummaryDto>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Week Name',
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
        id: 'totalWorkoutDays',
        header: 'Workout Days',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-foreground">{row.original.totalWorkoutDays}</span>
        ),
      },
      {
        id: 'totalRestDays',
        header: 'Rest Days',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{row.original.totalRestDays}</span>
        ),
      },
      {
        id: 'totalExercises',
        header: 'Total Exercises',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-foreground">{row.original.totalExercises}</span>
        ),
      },
      {
        id: 'totalDuration',
        header: 'Total Duration',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-foreground">
            {formatMinutesAndSeconds(row.original.totalDurationSeconds)}
          </span>
        ),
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
      setDeleteError(getApiErrorMessage(error, `Unable to delete "${deletingItem.name}".`));
    }
  };

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        title="Workout Weeks"
        description="Build reusable 7-day workout weeks by selecting existing Workout Days and Rest Days."
        actions={
          <Button
            onClick={() => {
              setEditingId(null);
              setFormDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add Workout Week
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
        searchPlaceholder="Search by week name..."
        sorting={sorting}
        onSortingChange={setSorting}
        onPageChange={setPage}
        onPageSizeChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        emptyTitle="No workout weeks found"
        emptyDescription="Click Add Workout Week to create your first 7-day workout week."
      />

      <WorkoutWeekFormDialog
        open={formDialogOpen}
        weekId={editingId}
        onOpenChange={(open) => {
          setFormDialogOpen(open);
          if (!open) setEditingId(null);
        }}
      />

      <WorkoutWeekDetailDialog
        open={Boolean(viewingId)}
        weekId={viewingId}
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
        title="Delete Workout Week"
        description={`Are you sure you want to delete "${deletingItem?.name}"? This action cannot be undone.`}
        errorMessage={deleteError}
        confirmLabel="Delete"
        destructive
        isLoading={mutations.remove.isPending}
        onConfirm={() => void handleConfirmDelete()}
      />
    </PageContainer>
  );
}
