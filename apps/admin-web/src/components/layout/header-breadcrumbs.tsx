'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { type BreadcrumbNode } from '@/components/layout/page-breadcrumbs';
import { useUiStore } from '@/stores/ui.store';

export function HeaderBreadcrumbs({ items }: { items: BreadcrumbNode[] }) {
  const pathname = usePathname();
  const setBreadcrumbsOverride = useUiStore((state) => state.setBreadcrumbsOverride);
  const serialized = JSON.stringify(items);

  useEffect(() => {
    const parsed = JSON.parse(serialized) as BreadcrumbNode[];
    setBreadcrumbsOverride(pathname, parsed);
    return () => setBreadcrumbsOverride(null, null);
  }, [pathname, serialized, setBreadcrumbsOverride]);

  return null;
}
