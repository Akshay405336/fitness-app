'use client';

import { AlertOctagon, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface ErrorBoundaryCardProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorBoundaryCard({
  title = 'Something went wrong',
  description = 'An unexpected rendering error occurred. You can retry loading this view.',
  onRetry,
}: ErrorBoundaryCardProps) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-4">
      <Card className="w-full max-w-md rounded-[12px] border-destructive/20">
        <CardHeader className="flex flex-row items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-error-surface text-destructive">
            <AlertOctagon className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{description}</p>
        </CardContent>
        {onRetry ? (
          <CardFooter>
            <Button type="button" onClick={onRetry} className="w-full">
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          </CardFooter>
        ) : null}
      </Card>
    </div>
  );
}
