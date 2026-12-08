'use client';

import { ActionMenu, type ActionMenuItem } from '@/components/common/action-menu';

interface DataTableRowActionsProps {
  items: ActionMenuItem[];
}

export function DataTableRowActions({ items }: DataTableRowActionsProps) {
  return <ActionMenu items={items} ariaLabel="Row actions" />;
}
