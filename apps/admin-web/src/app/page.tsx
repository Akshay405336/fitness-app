import { redirect } from 'next/navigation';

import { ROUTES } from '@/config/routes.config';
import { getServerAuthenticatedAdmin } from '@/lib/auth/server-session';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const admin = await getServerAuthenticatedAdmin();
  if (admin) {
    redirect(ROUTES.DASHBOARD);
  }
  redirect(ROUTES.LOGIN);
}
