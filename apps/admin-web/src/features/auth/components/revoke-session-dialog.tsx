'use client';

import { ConfirmationDialog } from '@/components/common/confirmation-dialog';

import { type AdminSessionItem } from '../types/auth.types';

interface RevokeSessionDialogProps {
  session: AdminSessionItem | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: (session: AdminSessionItem) => void;
}

export function RevokeSessionDialog({
  session,
  isLoading,
  onClose,
  onConfirm,
}: RevokeSessionDialogProps) {
  return (
    <ConfirmationDialog
      open={Boolean(session)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={session?.isCurrent ? 'Revoke current session?' : 'Revoke administrator session?'}
      description={
        session?.isCurrent
          ? 'Revoking your current session will sign you out immediately on this device.'
          : `This will immediately sign out "${session?.deviceName ?? 'this device'}" and invalidate its refresh tokens.`
      }
      confirmLabel="Revoke session"
      cancelLabel="Cancel"
      destructive
      isLoading={isLoading}
      onConfirm={() => {
        if (session) {
          onConfirm(session);
        }
      }}
    />
  );
}
