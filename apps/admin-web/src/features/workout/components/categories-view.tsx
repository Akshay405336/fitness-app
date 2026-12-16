'use client';

import {
  type MasterDataStatusDto,
  WORKOUT_ERROR_CODES,
  type WorkoutCategoryDto,
} from '@fitness/contracts';
import { type ColumnDef, type SortingState } from '@tanstack/react-table';
import { AlertTriangle, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ActionMenu } from '@/components/common/action-menu';
import { ConfirmationDialog } from '@/components/common/confirmation-dialog';
import { StatusBadge } from '@/components/common/status-badge';
import { DataTable } from '@/components/data-table/data-table';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { useCategoryMutations, useWorkoutCategoriesQuery } from '../hooks/use-workout-master-data';
import {
  formatReferenceUsage,
  getMasterStatusBadge,
  MASTER_STATUS_OPTIONS,
  resolveConfirmActionErrorMessage,
} from '../utils/workout-labels';
import { CategoryDetailDialog } from './category-detail-dialog';
import { MasterDataDialog, type MasterDataFormValues } from './master-data-dialog';

export function CategoriesView() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'displayOrder', desc: false }]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkoutCategoryDto | null>(null);
  const [viewingItem, setViewingItem] = useState<WorkoutCategoryDto | null>(null);
  const [confirmState, setConfirmState] = useState<{
    type: 'archive' | 'restore' | 'delete';
    item: WorkoutCategoryDto;
  } | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const activeSort = sorting[0];
  const sortBy = (
    activeSort?.id === 'name' || activeSort?.id === 'updatedAt' ? activeSort.id : 'displayOrder'
  ) as 'displayOrder' | 'name' | 'updatedAt';
  const sortOrder = activeSort?.desc ? 'desc' : 'asc';

  const query = useWorkoutCategoriesQuery({
    page,
    limit,
    search: search.trim() || undefined,
    status: (statusFilter || undefined) as MasterDataStatusDto | undefined,
    sortBy,
    sortOrder,
  });

  const mutations = useCategoryMutations();

  const columns = useMemo<ColumnDef<WorkoutCategoryDto>[]>(
    () => [
      {
        accessorKey: 'displayOrder',
        header: 'Order',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.displayOrder}
          </span>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Category',
        cell: ({ row }) => (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => setViewingItem(row.original)}
              className="text-left font-medium text-foreground transition-colors hover:text-primary hover:underline"
            >
              {row.original.name}
            </button>
            <div className="font-mono text-xs text-muted-foreground">{row.original.slug}</div>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        enableSorting: false,
        cell: ({ row }) => {
          const badge = getMasterStatusBadge(row.original.status);
          return <StatusBadge label={badge.label} variant={badge.variant} />;
        },
      },
      {
        id: 'usage',
        header: 'Usage',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.exerciseCount} exercises · {row.original.packageCount} packages
          </span>
        ),
      },
      {
        accessorKey: 'updatedAt',
        header: 'Updated',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {new Date(row.original.updatedAt).toLocaleDateString()}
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
              id: 'view',
              label: 'View',
              onClick: () => setViewingItem(item),
            },
            {
              id: 'edit',
              label: 'Edit',
              onClick: () => {
                setEditingItem(item);
                setDialogOpen(true);
              },
            },
            ...(item.status !== 'ARCHIVED'
              ? [
                  {
                    id: 'toggle-status',
                    label: item.status === 'ACTIVE' ? 'Set Inactive' : 'Set Active',
                    onClick: () =>
                      void mutations.changeStatus.mutateAsync({
                        id: item.id,
                        body: { status: item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' },
                      }),
                  },
                  {
                    id: 'archive',
                    label: 'Archive',
                    onClick: () => {
                      setConfirmError(null);
                      setConfirmState({ type: 'archive', item });
                    },
                  },
                ]
              : [
                  {
                    id: 'restore',
                    label: 'Restore',
                    onClick: () => {
                      setConfirmError(null);
                      setConfirmState({ type: 'restore', item });
                    },
                  },
                ]),
            {
              id: 'delete',
              label: 'Delete',
              destructive: true,
              separatorBefore: true,
              onClick: () => {
                setConfirmError(null);
                setConfirmState({ type: 'delete', item });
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
    [mutations.changeStatus],
  );

  const handleSubmit = async (values: MasterDataFormValues) => {
    if (editingItem) {
      await mutations.update.mutateAsync({
        id: editingItem.id,
        body: {
          name: values.name,
          slug: values.slug,
          description: values.description ?? null,
          displayOrder: values.displayOrder,
          ...(editingItem.status !== 'ARCHIVED' ? { status: values.status } : {}),
        },
      });
    } else {
      await mutations.create.mutateAsync({
        name: values.name,
        slug: values.slug,
        description: values.description ?? null,
        displayOrder: values.displayOrder,
        status: values.status,
      });
    }
    setDialogOpen(false);
    setEditingItem(null);
  };

  const isConfirmLoading =
    mutations.archive.isPending || mutations.restore.isPending || mutations.remove.isPending;

  const handleConfirmAction = async () => {
    if (!confirmState || isConfirmLoading) return;
    setConfirmError(null);
    try {
      if (confirmState.type === 'archive') {
        await mutations.archive.mutateAsync(confirmState.item.id);
      } else if (confirmState.type === 'restore') {
        await mutations.restore.mutateAsync(confirmState.item.id);
      } else {
        await mutations.remove.mutateAsync(confirmState.item.id);
        if ((query.data?.data.length ?? 0) <= 1 && page > 1) {
          setPage((prev) => Math.max(1, prev - 1));
        }
      }
      setConfirmState(null);
      setConfirmError(null);
    } catch (error) {
      setConfirmError(
        resolveConfirmActionErrorMessage({
          error,
          actionLabel: confirmState.type,
          itemName: confirmState.item.name,
          inUseCode: WORKOUT_ERROR_CODES.CATEGORY_IN_USE,
          usageText: formatReferenceUsage(confirmState.item),
        }),
      );
    }
  };

  const confirmDeleteUsage =
    confirmState?.type === 'delete' ? formatReferenceUsage(confirmState.item) : '';

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        title="Workout Categories"
        description="Organize exercises and workout packages into structured training categories."
        actions={
          <Button
            onClick={() => {
              setEditingItem(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add Category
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
        searchPlaceholder="Search categories by name or slug..."
        filters={[
          {
            id: 'status',
            label: 'Status',
            options: MASTER_STATUS_OPTIONS,
          },
        ]}
        filterValues={{ status: statusFilter }}
        onFilterChange={(_, value) => {
          setStatusFilter(value);
          setPage(1);
        }}
        sorting={sorting}
        onSortingChange={setSorting}
        onPageChange={setPage}
        onPageSizeChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        emptyTitle="No workout categories found"
        emptyDescription="Create your first category or adjust your active filters."
      />

      <MasterDataDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingItem(null);
        }}
        title={editingItem ? 'Edit Workout Category' : 'Create Workout Category'}
        description={
          editingItem
            ? 'Update category metadata, ordering, or status.'
            : 'Add a new category to classify exercises and workout packages.'
        }
        createSubmitLabel="Create Category"
        createSubmittingLabel="Creating..."
        initialValues={editingItem}
        isSubmitting={mutations.create.isPending || mutations.update.isPending}
        onSubmit={handleSubmit}
      />

      <CategoryDetailDialog
        open={Boolean(viewingItem)}
        category={viewingItem}
        onOpenChange={(open) => {
          if (!open) setViewingItem(null);
        }}
      />

      <ConfirmationDialog
        open={Boolean(confirmState)}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmState(null);
            setConfirmError(null);
          }
        }}
        title={
          confirmState?.type === 'delete'
            ? 'Delete Workout Category'
            : confirmState?.type === 'restore'
              ? 'Restore Workout Category'
              : 'Archive Workout Category'
        }
        description={
          confirmState?.type === 'delete'
            ? `Are you sure you want to permanently delete "${confirmState.item.name}"? This action cannot be undone.`
            : confirmState?.type === 'restore'
              ? `Restore "${confirmState?.item.name}" to Active status?`
              : `Archive "${confirmState?.item.name}"? Existing references remain intact, but it will no longer be selectable as active.`
        }
        warningNote={
          confirmDeleteUsage ? (
            <Alert className="border-amber-500/40 bg-warning-surface/60 text-foreground">
              <AlertTriangle
                className="h-4 w-4 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <AlertDescription className="text-xs">
                <strong>{confirmState?.item.name}</strong> is currently associated with{' '}
                {confirmDeleteUsage}. Associated exercises and packages will not be deleted.
              </AlertDescription>
            </Alert>
          ) : undefined
        }
        errorMessage={confirmError}
        confirmLabel={
          confirmState?.type === 'delete'
            ? 'Delete'
            : confirmState?.type === 'restore'
              ? 'Restore'
              : 'Archive'
        }
        destructive={confirmState?.type === 'delete'}
        isLoading={isConfirmLoading}
        onConfirm={handleConfirmAction}
      />
    </PageContainer>
  );
}
