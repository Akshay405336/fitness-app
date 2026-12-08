'use client';

import { ConfirmationDialog } from '@/components/common/confirmation-dialog';

interface LogoutAllDialogProps {
  open: boolean;
  isLoading: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function LogoutAllDialog({
  open,
  isLoading,
  onOpenChange,
  onConfirm,
}: LogoutAllDialogProps) {
  return (
    <ConfirmationDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log out of all devices?"
      description="This revokes every active administrator session across all browsers and devices, including your current session."
      confirmLabel="Log out all devices"
      cancelLabel="Cancel"
      destructive
      isLoading={isLoading}
      onConfirm={onConfirm}
    />
  );
}
