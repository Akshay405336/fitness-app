import { WifiOff } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface NetworkErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function NetworkErrorState({
  message = 'Cannot connect to the Fitness API server. Verify the backend is running and reachable.',
  onRetry,
}: NetworkErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[10px] border border-warning/30 bg-warning-surface/40 px-6 py-8 text-center"
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-warning-surface text-warning">
        <WifiOff className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">Connection Unavailable</h3>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-4">
          Retry connection
        </Button>
      ) : null}
    </div>
  );
}
