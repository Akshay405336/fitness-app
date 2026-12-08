'use client';

import { Activity, Database, RefreshCw, Server } from 'lucide-react';

import { StatusBadge, type StatusVariant } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useSystemHealth } from '../hooks/use-system-health';

function mapStatusVariant(status?: string): StatusVariant {
  if (status === 'ok' || status === 'up') return 'success';
  if (status === 'error' || status === 'down') return 'error';
  return 'warning';
}

export function SystemHealthCard() {
  const { liveness, readiness } = useSystemHealth();

  const isLoading = liveness.isLoading || readiness.isLoading;
  const hasError = liveness.isError || readiness.isError;
  const dbStatus = readiness.data?.details?.['database']?.status;
  const redisStatus = readiness.data?.details?.['redis']?.status;

  return (
    <Card className="rounded-[10px] border-border shadow-xs">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Live Backend Health</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Connected to <code className="text-[11px]">GET /api/v1/health/live</code> &amp;{' '}
            <code className="text-[11px]">/ready</code>
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={() => {
            void liveness.refetch();
            void readiness.refetch();
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : hasError ? (
          <div className="flex items-center justify-between rounded-lg border border-destructive/20 bg-error-surface/50 px-3 py-2.5 text-xs">
            <span className="font-medium text-destructive">
              API server unreachable or readiness failed
            </span>
            <StatusBadge label="Offline" variant="error" />
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Server className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span>API Process</span>
              </div>
              <StatusBadge
                label={liveness.data?.status === 'ok' ? 'Healthy' : 'Degraded'}
                variant={mapStatusVariant(liveness.data?.status)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Database className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span>PostgreSQL</span>
              </div>
              <StatusBadge
                label={dbStatus === 'up' ? 'Connected' : 'Down'}
                variant={mapStatusVariant(dbStatus)}
              />
            </div>

            {redisStatus ? (
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2.5 sm:col-span-2">
                <span className="text-xs font-medium text-foreground">Redis Cache</span>
                <StatusBadge
                  label={redisStatus === 'up' ? 'Connected' : 'Down'}
                  variant={mapStatusVariant(redisStatus)}
                />
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
