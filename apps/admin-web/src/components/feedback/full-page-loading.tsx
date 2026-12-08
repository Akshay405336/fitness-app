import { LoadingSpinner } from './loading-spinner';

interface FullPageLoadingProps {
  message?: string;
}

export function FullPageLoading({ message = 'Loading workspace...' }: FullPageLoadingProps) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <LoadingSpinner size="lg" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
