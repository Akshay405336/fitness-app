'use client';

import { ErrorBoundaryCard } from '@/components/feedback/error-boundary-card';

export default function RouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorBoundaryCard onRetry={reset} />;
}
