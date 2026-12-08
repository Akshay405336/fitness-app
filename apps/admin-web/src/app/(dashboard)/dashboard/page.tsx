import { DashboardPage } from '@/features/dashboard/components/dashboard-page';
import { requireServerAuthenticatedAdmin } from '@/lib/auth/server-session';

export default async function DashboardRoute() {
  const admin = await requireServerAuthenticatedAdmin();
  return <DashboardPage initialAdmin={admin} />;
}
