import { type ReactNode } from 'react';

import { requireServerAuthenticatedAdmin } from '@/lib/auth/server-session';

export const dynamic = 'force-dynamic';

export default async function DashboardGroupLayout({ children }: { children: ReactNode }) {
  await requireServerAuthenticatedAdmin();
  return <>{children}</>;
}
