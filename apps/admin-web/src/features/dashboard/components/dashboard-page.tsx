'use client';

import { type AdminProfile } from '@fitness/contracts';
import {
  ArrowRight,
  Dumbbell,
  LayoutDashboard,
  ShieldCheck,
  UserCircle2,
  Utensils,
} from 'lucide-react';
import Link from 'next/link';

import { EmptyState } from '@/components/common/empty-state';
import { SectionHeader } from '@/components/common/section-header';
import { StatusBadge } from '@/components/common/status-badge';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NAVIGATION_GROUPS } from '@/config/navigation.config';
import { ROUTES } from '@/config/routes.config';
import { AuthenticatedAdminShell } from '@/features/auth/components/authenticated-admin-shell';
import { AUTH_ROLE_LABELS } from '@/features/auth/constants/auth.constants';
import { useCurrentAdmin } from '@/features/auth/hooks/use-current-admin';
import { formatDisplayDate } from '@/lib/dates/date.utils';

import { SystemHealthCard } from './system-health-card';

interface DashboardPageProps {
  initialAdmin: AdminProfile;
}

export function DashboardPage({ initialAdmin }: DashboardPageProps) {
  const { data: admin } = useCurrentAdmin(initialAdmin);
  const currentAdmin = admin ?? initialAdmin;

  const enabledModules = NAVIGATION_GROUPS.flatMap((group) =>
    group.items.filter((item) => item.enabled),
  );

  return (
    <AuthenticatedAdminShell
      initialAdmin={currentAdmin}
      breadcrumbs={[{ label: 'Overview' }, { label: 'Dashboard' }]}
    >
      <PageContainer>
        <PageHeader
          title={`Welcome back, ${currentAdmin.firstName}`}
          description="Monitor live system health and manage your administrator session."
          actions={
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href={ROUTES.ACCOUNT_SECURITY}>
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Account Security</span>
              </Link>
            </Button>
          }
        />

        <section className="grid gap-4 lg:grid-cols-3">
          <Card className="rounded-[10px] border-border shadow-xs lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <UserCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Administrator Account</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Verified database-backed session details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Administrator</dt>
                  <dd className="mt-0.5 text-sm font-medium text-foreground">
                    {currentAdmin.firstName} {currentAdmin.lastName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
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
                  <dt className="text-xs text-muted-foreground">Status</dt>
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
                      : 'Current session'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Provisioned</dt>
                  <dd className="mt-0.5 text-sm font-medium text-foreground">
                    {formatDisplayDate(currentAdmin.createdAt, 'MMM d, yyyy')}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <SystemHealthCard />
        </section>

        <section className="space-y-3">
          <SectionHeader
            title="Enabled Application Modules"
            description="Modules currently active in the administration console."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            {enabledModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <Card key={mod.id} className="rounded-[10px] border-border shadow-xs">
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{mod.label}</p>
                        <p className="text-xs text-muted-foreground">Active module</p>
                      </div>
                    </div>
                    <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
                      <Link href={mod.href}>
                        <span>Open</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader
            title="Platform Business Modules"
            description="Workout, nutrition, and lifestyle management modules will appear here in upcoming phases."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <EmptyState
              icon={Dumbbell}
              title="Workout Management Not Yet Enabled"
              description="Exercise categories, exercise library, workout templates, and program management will be added in future phases."
            />
            <EmptyState
              icon={Utensils}
              title="Nutrition Management Not Yet Enabled"
              description="Food library, serving conversions, and calendar-based nutrition tracking will be added in future phases."
            />
          </div>
        </section>

        <div className="hidden" aria-hidden="true">
          <LayoutDashboard />
        </div>
      </PageContainer>
    </AuthenticatedAdminShell>
  );
}
