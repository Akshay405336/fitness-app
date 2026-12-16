'use client';

import { type WorkoutPackageSummaryDto } from '@fitness/contracts';
import { type ColumnDef, type SortingState } from '@tanstack/react-table';
import { CalendarDays, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { ActionMenu } from '@/components/common/action-menu';
import { ConfirmationDialog } from '@/components/common/confirmation-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes.config';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { useWorkoutPackageMutations, useWorkoutPackagesQuery } from '../hooks/use-workout-packages';
import { formatMinutesAndSeconds } from '../utils/workout-labels';
import { PackageFormDialog } from './package-dialogs';

export function PackagesListView() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'updatedAt', desc: true }]);

  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<WorkoutPackageSummaryDto | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeSort = sorting[0];
  const sortBy = (
    activeSort?.id === 'name' || activeSort?.id === 'createdAt' ? activeSort.id : 'updatedAt'
  ) as 'name' | 'createdAt' | 'updatedAt';
  const sortOrder = activeSort?.desc === false ? 'asc' : 'desc';

  const query = useWorkoutPackagesQuery({
    page,
    limit,
    search: search.trim() || undefined,
    sortBy,
    sortOrder,
  });

  const mutations = useWorkoutPackageMutations();

  const columns = useMemo<ColumnDef<WorkoutPackageSummaryDto>[]>(
    () => [
      {
        id: 'cover',
        header: 'Cover Image',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return item.coverMedia ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.coverMedia.accessUrl}
              alt={item.name}
              className="h-11 w-16 rounded-md border border-border object-cover"
            />
          ) : (
            <div className="flex h-11 w-16 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
            </div>
          );
        },
      },
      {
        accessorKey: 'name',
        header: ({ column }) => <DataTableColumnHeader column={column} title="Package Name" />,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-0">
              <Link
                href={`${ROUTES.WORKOUT_PACKAGES}/${item.id}/preview`}
                className="font-medium text-foreground transition-colors hover:text-primary hover:underline"
              >
                {item.name}
              </Link>
              {item.description ? (
                <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">
                  {item.description}
                </p>
              ) : null}
            </div>
          );
        },
      },
      {
        id: 'totalWeeks',
        header: 'Total Weeks',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-foreground">{row.original.totalWeeks}</span>
        ),
      },
      {
        id: 'totalDays',
        header: 'Total Days',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-foreground">{row.original.totalDays}</span>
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
        id: 'totalDurationSeconds',
        header: 'Total Duration',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatMinutesAndSeconds(row.original.totalDurationSeconds)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const items = [
            {
              id: 'preview',
              label: 'Preview',
              onClick: () => router.push(`${ROUTES.WORKOUT_PACKAGES}/${item.id}/preview`),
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
    [router],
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
        title="Workout Packages"
        description="Build multi-week workout programmes by arranging reusable 7-day Workout Weeks."
        actions={
          <Button
            onClick={() => {
              setEditingId(null);
              setFormDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add Workout Package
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
        searchPlaceholder="Search by package name..."
        sorting={sorting}
        onSortingChange={setSorting}
        onPageChange={setPage}
        onPageSizeChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        emptyTitle="No workout packages found"
        emptyDescription="Click Add Workout Package to build your first multi-week programme."
      />

      <PackageFormDialog
        open={formDialogOpen}
        packageId={editingId}
        onOpenChange={(open) => {
          setFormDialogOpen(open);
          if (!open) setEditingId(null);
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
        title="Delete Workout Package"
        description={
          deletingItem
            ? `Delete "${deletingItem.name}"? Referenced Workout Weeks, Workout Days, and Exercise Library records will remain intact.`
            : ''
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
