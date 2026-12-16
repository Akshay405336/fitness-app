'use client';

import { type WorkoutCategoryDto } from '@fitness/contracts';

import { MasterDataDetailDialog } from './master-data-detail-dialog';

interface CategoryDetailDialogProps {
  open: boolean;
  category: WorkoutCategoryDto | null;
  onOpenChange: (open: boolean) => void;
}

export function CategoryDetailDialog({ open, category, onOpenChange }: CategoryDetailDialogProps) {
  return (
    <MasterDataDetailDialog
      open={open}
      title="Workout Category Details"
      description="View category metadata, usage references, and lifecycle timestamps."
      item={category}
      onOpenChange={onOpenChange}
    />
  );
}
