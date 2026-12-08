'use client';

import { type Table } from '@tanstack/react-table';
import { type ReactNode } from 'react';

import { SearchInput } from '@/components/common/search-input';

import { type DataTableFilterConfig } from './data-table.types';
import { DataTableFilter } from './data-table-filter';
import { DataTableViewOptions } from './data-table-view-options';

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: DataTableFilterConfig[];
  filterValues?: Record<string, string>;
  onFilterChange?: (filterId: string, value: string) => void;
  bulkActions?: (selectedRows: TData[]) => ReactNode;
  toolbarActions?: ReactNode;
}

export function DataTableToolbar<TData>({
  table,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filters,
  filterValues,
  onFilterChange,
  bulkActions,
  toolbarActions,
}: DataTableToolbarProps<TData>) {
  const selectedRows = table.getFilteredSelectedRowModel().rows.map((row) => row.original);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {onSearchChange ? (
          <SearchInput
            value={searchValue ?? ''}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
            className="w-full sm:w-64"
          />
        ) : null}
        {filters && onFilterChange
          ? filters.map((filter) => (
              <DataTableFilter
                key={filter.id}
                filter={filter}
                value={filterValues?.[filter.id] ?? 'all'}
                onChange={(value) => onFilterChange(filter.id, value)}
              />
            ))
          : null}
        {selectedRows.length > 0 && bulkActions ? (
          <div className="flex items-center gap-2 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
            <span>{selectedRows.length} selected</span>
            {bulkActions(selectedRows)}
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        {toolbarActions}
        <DataTableViewOptions table={table} />
      </div>
    </div>
  );
}
