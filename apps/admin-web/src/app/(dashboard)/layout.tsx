import { cookies } from 'next/headers';
import { type ReactNode } from 'react';

import { AuthenticatedAdminShell } from '@/features/auth/components/authenticated-admin-shell';
import { requireServerAuthenticatedAdmin } from '@/lib/auth/server-session';

export const dynamic = 'force-dynamic';

export default async function DashboardGroupLayout({ children }: { children: ReactNode }) {
  const admin = await requireServerAuthenticatedAdmin();
  const cookieStore = await cookies();
  const sidebarCookie = cookieStore.get('sidebar_state')?.value;
  const defaultSidebarOpen = sidebarCookie !== 'false';

  return (
    <AuthenticatedAdminShell initialAdmin={admin} defaultSidebarOpen={defaultSidebarOpen}>
      {children}
    </AuthenticatedAdminShell>
  );
}
