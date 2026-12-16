'use client';

import { type AdminProfile } from '@fitness/contracts';
import { type ReactNode } from 'react';

import { AdminLayout } from '@/components/layout/admin-layout';
import { type BreadcrumbNode } from '@/components/layout/page-breadcrumbs';

import { useCurrentAdmin } from '../hooks/use-current-admin';
import { useLogout } from '../hooks/use-logout';

interface AuthenticatedAdminShellProps {
  initialAdmin: AdminProfile;
  breadcrumbs?: BreadcrumbNode[];
  defaultSidebarOpen?: boolean;
  children: ReactNode;
}

export function AuthenticatedAdminShell({
  initialAdmin,
  breadcrumbs,
  defaultSidebarOpen = true,
  children,
}: AuthenticatedAdminShellProps) {
  const { data: admin } = useCurrentAdmin(initialAdmin);
  const logoutMutation = useLogout();

  return (
    <AdminLayout
      admin={admin ?? initialAdmin}
      breadcrumbs={breadcrumbs}
      defaultSidebarOpen={defaultSidebarOpen}
      onLogout={() => logoutMutation.mutate()}
      isLoggingOut={logoutMutation.isPending}
    >
      {children}
    </AdminLayout>
  );
}
