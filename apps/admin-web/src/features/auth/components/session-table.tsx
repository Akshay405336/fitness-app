'use client';

import { type ColumnDef } from '@tanstack/react-table';
import { Monitor, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table/data-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { Button } from '@/components/ui/button';
import { formatDisplayDate, formatRelativeTime } from '@/lib/dates/date.utils';

import { type AdminSessionItem } from '../types/auth.types';
import { RevokeSessionDialog } from './revoke-session-dialog';
import { SessionStatusBadge } from './session-status-badge';

interface SessionTableProps {
  sessions: AdminSessionItem[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  isRevoking: boolean;
  onRevokeSession: (session: AdminSessionItem) => Promise<void>;
}

export function SessionTable({
  sessions,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  isRevoking,
  onRevokeSession,
}: SessionTableProps) {
  const [selectedSession, setSelectedSession] = useState<AdminSessionItem | null>(null);

  const columns = useMemo<ColumnDef<AdminSessionItem>[]>(
    () => [
      {
        accessorKey: 'deviceName',
        header: ({ column }) => <DataTableColumnHeader column={column} title="Device" />,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="font-medium text-foreground">
              {row.original.deviceName ?? 'Unknown device'}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'browser',
        header: 'Browser & OS',
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {[row.original.browser, row.original.os].filter(Boolean).join(' · ') || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'lastUsedAt',
        header: ({ column }) => <DataTableColumnHeader column={column} title="Last Active" />,
        cell: ({ row }) => (
          <span title={row.original.lastUsedAt}>{formatRelativeTime(row.original.lastUsedAt)}</span>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {formatDisplayDate(row.original.createdAt, 'MMM d, yyyy HH:mm')}
          </span>
        ),
      },
      {
        accessorKey: 'expiresAt',
        header: 'Expires',
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {formatDisplayDate(row.original.expiresAt, 'MMM d, yyyy')}
          </span>
        ),
      },
      {
        accessorKey: 'isCurrent',
        header: 'Status',
        cell: ({ row }) => <SessionStatusBadge isCurrent={row.original.isCurrent} />,
      },
      {
        id: 'actions',
        header: '',
        enableHiding: false,
        cell: ({ row }) => (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-xs text-destructive hover:bg-error-surface/60 hover:text-destructive"
            onClick={() => setSelectedSession(row.original)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Revoke</span>
          </Button>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={sessions}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={onRetry}
        emptyTitle="No active sessions"
        emptyDescription="No active administrator sessions were found."
      />

      <RevokeSessionDialog
        session={selectedSession}
        isLoading={isRevoking}
        onClose={() => setSelectedSession(null)}
        onConfirm={(session) => {
          void onRevokeSession(session).then(() => {
            setSelectedSession(null);
          });
        }}
      />
    </>
  );
}
