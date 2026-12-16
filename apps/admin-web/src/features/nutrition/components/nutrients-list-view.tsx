'use client';

import { type NutrientDto } from '@fitness/contracts';
import { type ColumnDef, type SortingState } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ActionMenu } from '@/components/common/action-menu';
import { ConfirmationDialog } from '@/components/common/confirmation-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { useNutrientMutations, useNutrientsQuery } from '../hooks/use-nutrients';
import { NUTRIENT_UNIT_LABELS, NUTRIENT_UNIT_SHORT_LABELS } from '../utils/nutrition-labels';
import { NutrientDetailDialog, NutrientFormDialog } from './nutrient-dialogs';

export function NutrientsListView() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }]);

  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<NutrientDto | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeSort = sorting[0];
  const sortBy = (
    activeSort?.id === 'unit' || activeSort?.id === 'createdAt' || activeSort?.id === 'updatedAt'
      ? activeSort.id
      : 'name'
  ) as 'name' | 'unit' | 'createdAt' | 'updatedAt';
  const sortOrder = activeSort?.desc ? 'desc' : 'asc';

  const query = useNutrientsQuery({
    page,
    limit,
    search: search.trim() || undefined,
    sortBy,
    sortOrder,
  });

  const mutations = useNutrientMutations();

  const columns = useMemo<ColumnDef<NutrientDto>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => <DataTableColumnHeader column={column} title="Nutrient Name" />,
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
        accessorKey: 'unit',
        header: ({ column }) => <DataTableColumnHeader column={column} title="Unit" />,
        cell: ({ row }) => (
          <Badge variant="secondary" title={NUTRIENT_UNIT_LABELS[row.original.unit]}>
            {NUTRIENT_UNIT_SHORT_LABELS[row.original.unit]}
          </Badge>
        ),
      },
      {
        id: 'description',
        header: 'Description',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="line-clamp-1 max-w-md text-sm text-muted-foreground">
            {row.original.description ?? '—'}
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
        title="Nutrients"
        description="Manage reusable nutrients and measurement units used across the Food Library."
        actions={
          <Button
            onClick={() => {
              setEditingId(null);
              setFormDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add Nutrient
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
        searchPlaceholder="Search by nutrient name..."
        sorting={sorting}
        onSortingChange={setSorting}
        onPageChange={setPage}
        onPageSizeChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        emptyTitle="No nutrients found"
        emptyDescription="Click Add Nutrient to define nutrients like Calories, Protein, Carbohydrates, Fat, and Fiber."
      />

      <NutrientFormDialog
        open={formDialogOpen}
        nutrientId={editingId}
        onOpenChange={(open) => {
          setFormDialogOpen(open);
          if (!open) setEditingId(null);
        }}
      />

      <NutrientDetailDialog
        open={Boolean(viewingId)}
        nutrientId={viewingId}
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
        title="Delete Nutrient"
        description={
          deletingItem
            ? `Are you sure you want to delete "${deletingItem.name}"? Nutrients referenced by existing food items cannot be deleted.`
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
