import { redirect } from 'next/navigation';
import { type ReactNode } from 'react';

import { ROUTES } from '@/config/routes.config';
import { getServerAuthenticatedAdmin } from '@/lib/auth/server-session';

export const dynamic = 'force-dynamic';

export default async function AuthGroupLayout({ children }: { children: ReactNode }) {
  const admin = await getServerAuthenticatedAdmin();
  if (admin) {
    redirect(ROUTES.DASHBOARD);
  }

  return <>{children}</>;
}
