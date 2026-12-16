'use client';

import { CORE_NUTRIENT_CODES, type FoodDto, type NutrientDto } from '@fitness/contracts';
import { type ColumnDef, type SortingState } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ActionMenu } from '@/components/common/action-menu';
import { ConfirmationDialog } from '@/components/common/confirmation-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { useFoodMutations, useFoodsQuery } from '../hooks/use-foods';
import { useNutrientsQuery } from '../hooks/use-nutrients';
import { findFoodNutrientByNutrientId, formatNutrientValue } from '../utils/nutrition-labels';
import { FoodDetailDialog, FoodFormDialog } from './food-dialogs';

const SUMMARY_COLUMN_SPECS = [
  { id: 'calories', code: CORE_NUTRIENT_CODES.CALORIES, fallbackLabel: 'Calories' },
  { id: 'protein', code: CORE_NUTRIENT_CODES.PROTEIN, fallbackLabel: 'Protein' },
  { id: 'carbohydrates', code: CORE_NUTRIENT_CODES.CARBOHYDRATES, fallbackLabel: 'Carbohydrates' },
  { id: 'fat', code: CORE_NUTRIENT_CODES.FAT, fallbackLabel: 'Fat' },
  { id: 'fiber', code: CORE_NUTRIENT_CODES.FIBER, fallbackLabel: 'Fiber' },
] as const;

export function FoodsListView() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'updatedAt', desc: true }]);

  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<FoodDto | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeSort = sorting[0];
  const sortBy = (
    activeSort?.id === 'name' ||
    activeSort?.id === 'baseQuantityGrams' ||
    activeSort?.id === 'createdAt'
      ? activeSort.id
      : 'updatedAt'
  ) as 'name' | 'baseQuantityGrams' | 'createdAt' | 'updatedAt';
  const sortOrder = activeSort?.desc === false ? 'asc' : 'desc';

  const query = useFoodsQuery({
    page,
    limit,
    search: search.trim() || undefined,
    sortBy,
    sortOrder,
  });

  const nutrientsQuery = useNutrientsQuery({
    page: 1,
    limit: 100,
    sortBy: 'name',
    sortOrder: 'asc',
  });

  const mutations = useFoodMutations();

  // Bind each summary column to its actual stable Nutrient ID (resolved via immutable internal code).
  const resolvedColumns = useMemo(() => {
    const masterList = nutrientsQuery.data?.data ?? [];
    const byCode = new Map<string, NutrientDto>();
    for (const nutrient of masterList) {
      if (!byCode.has(nutrient.code)) {
        byCode.set(nutrient.code, nutrient);
      }
    }

    return SUMMARY_COLUMN_SPECS.map((spec) => {
      const resolved = byCode.get(spec.code);
      return {
        ...spec,
        nutrientId: resolved?.id,
        headerLabel: resolved?.name ?? spec.fallbackLabel,
      };
    });
  }, [nutrientsQuery.data]);

  const columns = useMemo<ColumnDef<FoodDto>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => <DataTableColumnHeader column={column} title="Food Name" />,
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
        accessorKey: 'baseQuantityGrams',
        header: ({ column }) => <DataTableColumnHeader column={column} title="Base Quantity" />,
        cell: ({ row }) => (
          <span className="text-sm text-foreground">{row.original.baseQuantityGrams} g</span>
        ),
      },
      ...resolvedColumns.map<ColumnDef<FoodDto>>((col) => ({
        id: col.id,
        header: col.headerLabel,
        enableSorting: false,
        cell: ({ row }) => {
          const match = findFoodNutrientByNutrientId(
            row.original.nutrientValues,
            col.nutrientId,
            col.code,
          );
          return (
            <span className="text-sm text-muted-foreground">
              {match ? formatNutrientValue(match.value, match.unit) : '—'}
            </span>
          );
        },
      })),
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
    [resolvedColumns],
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
        title="Food Library"
        description="Create reusable food items with nutritional values dynamically linked to your Nutrients master list."
        actions={
          <Button
            onClick={() => {
              setEditingId(null);
              setFormDialogOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add Food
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
        searchPlaceholder="Search by food name..."
        sorting={sorting}
        onSortingChange={setSorting}
        onPageChange={setPage}
        onPageSizeChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        emptyTitle="No food items found"
        emptyDescription="Click Add Food to add reusable food items to the Food Library."
      />

      <FoodFormDialog
        open={formDialogOpen}
        foodId={editingId}
        onOpenChange={(open) => {
          setFormDialogOpen(open);
          if (!open) setEditingId(null);
        }}
      />

      <FoodDetailDialog
        open={Boolean(viewingId)}
        foodId={viewingId}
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
        title="Delete Food Item"
        description={
          deletingItem
            ? `Are you sure you want to delete "${deletingItem.name}"? Referenced nutrients will remain intact.`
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
