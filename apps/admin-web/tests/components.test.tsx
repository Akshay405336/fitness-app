import { type ColumnDef } from '@tanstack/react-table';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EmptyState } from '@/components/common/empty-state';
import { StatCard } from '@/components/common/stat-card';
import { StatusBadge } from '@/components/common/status-badge';
import { DataTable } from '@/components/data-table/data-table';

interface SampleRow {
  id: string;
  name: string;
}

const columns: ColumnDef<SampleRow>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
  },
];

describe('Reusable UI components', () => {
  it('renders StatCard, StatusBadge, and EmptyState', () => {
    render(
      <div>
        <StatCard title="Sample Metric" value="42" subtitle="Demo subtitle" />
        <StatusBadge label="Active" variant="success" />
        <EmptyState title="Nothing here" description="No items available" />
      </div>,
    );

    expect(screen.getByText('Sample Metric')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('renders DataTable rows and empty state cleanly', () => {
    const { rerender } = render(
      <DataTable columns={columns} data={[{ id: '1', name: 'Row One' }]} />,
    );

    expect(screen.getByText('Row One')).toBeInTheDocument();

    rerender(<DataTable columns={columns} data={[]} emptyTitle="Empty Table" />);
    expect(screen.getByText('Empty Table')).toBeInTheDocument();
  });
});
