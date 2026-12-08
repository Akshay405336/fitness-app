'use client';

import { ErrorBoundaryCard } from '@/components/feedback/error-boundary-card';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <ErrorBoundaryCard
          title="Application Error"
          description="A critical error occurred in the admin shell."
          onRetry={reset}
        />
      </body>
    </html>
  );
}
