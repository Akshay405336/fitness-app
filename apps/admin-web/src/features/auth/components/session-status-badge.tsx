import { StatusBadge } from '@/components/common/status-badge';

interface SessionStatusBadgeProps {
  isCurrent: boolean;
}

export function SessionStatusBadge({ isCurrent }: SessionStatusBadgeProps) {
  return isCurrent ? (
    <StatusBadge label="Current Session" variant="success" />
  ) : (
    <StatusBadge label="Active" variant="info" />
  );
}
