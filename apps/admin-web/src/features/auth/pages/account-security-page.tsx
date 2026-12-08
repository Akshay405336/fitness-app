'use client';

import { type AdminProfile } from '@fitness/contracts';
import { KeyRound, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { useState } from 'react';

import { SectionHeader } from '@/components/common/section-header';
import { StatusBadge } from '@/components/common/status-badge';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDisplayDate } from '@/lib/dates/date.utils';
import { getQueryErrorMessage } from '@/lib/query/query-error-handler';

import { AuthenticatedAdminShell } from '../components/authenticated-admin-shell';
import { LogoutAllDialog } from '../components/logout-all-dialog';
import { SessionTable } from '../components/session-table';
import { AUTH_ROLE_LABELS } from '../constants/auth.constants';
import { useCurrentAdmin } from '../hooks/use-current-admin';
import { useLogoutAll } from '../hooks/use-logout-all';
import { useRevokeSession } from '../hooks/use-revoke-session';
import { useSessions } from '../hooks/use-sessions';

interface AccountSecurityPageProps {
  initialAdmin: AdminProfile;
}

export function AccountSecurityPage({ initialAdmin }: AccountSecurityPageProps) {
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);

  const { data: admin } = useCurrentAdmin(initialAdmin);
  const sessionsQuery = useSessions();
  const revokeMutation = useRevokeSession();
  const logoutAllMutation = useLogoutAll();

  const currentAdmin = admin ?? initialAdmin;

  return (
    <AuthenticatedAdminShell
      initialAdmin={currentAdmin}
      breadcrumbs={[{ label: 'Account' }, { label: 'Security' }]}
    >
      <PageContainer>
        <PageHeader
          title="Account Security"
          description="Review your administrator profile, active sessions, and device access controls."
        />

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="rounded-[10px] border-border shadow-xs lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Administrator Information</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Read-only identity details provisioned via server configuration.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">First name</dt>
                  <dd className="mt-0.5 text-sm font-medium text-foreground">
                    {currentAdmin.firstName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Last name</dt>
                  <dd className="mt-0.5 text-sm font-medium text-foreground">
                    {currentAdmin.lastName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email address</dt>
                  <dd className="mt-0.5 text-sm font-medium text-foreground">
                    {currentAdmin.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Role</dt>
                  <dd className="mt-0.5 text-sm font-medium text-foreground">
                    {AUTH_ROLE_LABELS[currentAdmin.role]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Account status</dt>
                  <dd className="mt-1">
                    <StatusBadge
                      label={currentAdmin.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      variant={currentAdmin.status === 'ACTIVE' ? 'success' : 'error'}
                    />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Last login</dt>
                  <dd className="mt-0.5 text-sm font-medium text-foreground">
                    {currentAdmin.lastLoginAt
                      ? formatDisplayDate(currentAdmin.lastLoginAt, 'MMM d, yyyy HH:mm')
                      : 'First session'}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="rounded-[10px] border-border shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Session Controls</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Invalidate every active administrator session across all devices.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  variant="destructive"
                  className="w-full gap-2"
                  onClick={() => setLogoutAllOpen(true)}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Log out of all devices</span>
                </Button>
              </CardContent>
            </Card>

            <Alert className="border-border bg-card">
              <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
              <AlertTitle className="text-xs font-semibold">Credential Management</AlertTitle>
              <AlertDescription className="text-xs text-muted-foreground">
                Administrator credentials are managed through secure server configuration. Rotating
                credentials automatically invalidates existing active sessions.
              </AlertDescription>
            </Alert>
          </div>
        </div>

        <section className="space-y-3">
          <SectionHeader
            title="Active Sessions"
            description="Devices and browsers currently signed in to your administrator account."
          />

          <SessionTable
            sessions={sessionsQuery.data?.sessions ?? []}
            isLoading={sessionsQuery.isLoading}
            isError={sessionsQuery.isError}
            errorMessage={
              sessionsQuery.error ? getQueryErrorMessage(sessionsQuery.error) : undefined
            }
            onRetry={() => void sessionsQuery.refetch()}
            isRevoking={revokeMutation.isPending}
            onRevokeSession={async (session) => {
              await revokeMutation.mutateAsync({
                sessionId: session.id,
                isCurrent: session.isCurrent,
              });
            }}
          />
        </section>

        <LogoutAllDialog
          open={logoutAllOpen}
          isLoading={logoutAllMutation.isPending}
          onOpenChange={setLogoutAllOpen}
          onConfirm={() => {
            logoutAllMutation.mutate(undefined, {
              onSettled: () => setLogoutAllOpen(false),
            });
          }}
        />
      </PageContainer>
    </AuthenticatedAdminShell>
  );
}
