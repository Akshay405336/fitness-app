'use client';

import { type BodyRegionDto, type MasterDataStatusDto } from '@fitness/contracts';

import { StatusBadge } from '@/components/common/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';

import { BODY_REGION_LABELS, getMasterStatusBadge } from '../utils/workout-labels';

export interface MasterDataDetailItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  status: MasterDataStatusDto;
  archivedAt: string | null;
  exerciseCount: number;
  packageCount?: number;
  bodyRegion?: BodyRegionDto;
  createdAt: string;
  updatedAt: string;
}

interface MasterDataDetailDialogProps {
  open: boolean;
  title: string;
  description: string;
  item: MasterDataDetailItem | null;
  onOpenChange: (open: boolean) => void;
}

export function MasterDataDetailDialog({
  open,
  title,
  description,
  item,
  onOpenChange,
}: MasterDataDetailDialogProps) {
  const statusBadge = item ? getMasterStatusBadge(item.status) : null;

  return (
    <Dialog open={open && Boolean(item)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[500px]">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {item ? (
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
              <div className="min-w-0 space-y-1">
                <p className="text-base font-semibold break-words text-foreground">{item.name}</p>
                <p className="font-mono text-xs break-all text-muted-foreground">{item.slug}</p>
              </div>
              {statusBadge ? (
                <StatusBadge label={statusBadge.label} variant={statusBadge.variant} />
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {item.bodyRegion ? (
                <div className="space-y-1 sm:col-span-2">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Body Region
                  </p>
                  <Badge variant="secondary">{BODY_REGION_LABELS[item.bodyRegion]}</Badge>
                </div>
              ) : null}

              <div className="space-y-1">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Display Order
                </p>
                <p className="font-mono text-sm font-medium text-foreground">{item.displayOrder}</p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Usage
                </p>
                <p className="text-sm text-foreground">
                  {item.exerciseCount} {item.exerciseCount === 1 ? 'exercise' : 'exercises'}
                  {item.packageCount !== undefined
                    ? ` · ${item.packageCount} ${item.packageCount === 1 ? 'package' : 'packages'}`
                    : ''}
                </p>
              </div>
            </div>

            <Separator />

            <div className="space-y-1.5">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Description
              </p>
              <p className="text-sm whitespace-pre-wrap text-foreground">
                {item.description?.trim() ? (
                  item.description
                ) : (
                  <span className="text-muted-foreground">No description provided.</span>
                )}
              </p>
            </div>

            <Separator />

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="space-y-0.5">
                <p className="font-medium text-muted-foreground">Created</p>
                <p className="text-foreground">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
              <div className="space-y-0.5">
                <p className="font-medium text-muted-foreground">Last Updated</p>
                <p className="text-foreground">{new Date(item.updatedAt).toLocaleString()}</p>
              </div>
              {item.archivedAt ? (
                <div className="space-y-0.5 sm:col-span-2">
                  <p className="font-medium text-muted-foreground">Archived</p>
                  <p className="text-foreground">{new Date(item.archivedAt).toLocaleString()}</p>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        <DialogFooter className="shrink-0 border-t border-border bg-muted/20 px-6 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
