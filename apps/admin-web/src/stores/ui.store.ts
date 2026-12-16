'use client';

import { create } from 'zustand';

import { type BreadcrumbNode } from '@/components/layout/page-breadcrumbs';

interface UiState {
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  breadcrumbsOverridePath: string | null;
  breadcrumbsOverride: BreadcrumbNode[] | null;
  setBreadcrumbsOverride: (pathname: string | null, items: BreadcrumbNode[] | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open }),
  breadcrumbsOverridePath: null,
  breadcrumbsOverride: null,
  setBreadcrumbsOverride: (pathname, items) =>
    set({ breadcrumbsOverridePath: pathname, breadcrumbsOverride: items }),
}));
