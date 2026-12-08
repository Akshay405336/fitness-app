import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type StatusVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

const VARIANT_CLASSES: Record<StatusVariant, string> = {
  success: 'border-success/20 bg-success-surface text-success',
  warning: 'border-warning/20 bg-warning-surface text-warning',
  error: 'border-destructive/20 bg-error-surface text-destructive',
  info: 'border-info/20 bg-info-surface text-info',
  neutral: 'border-border bg-muted text-muted-foreground',
};

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
  dot?: boolean;
  className?: string;
}

export function StatusBadge({
  label,
  variant = 'neutral',
  dot = true,
  className,
}: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" /> : null}
      <span>{label}</span>
    </Badge>
  );
}
