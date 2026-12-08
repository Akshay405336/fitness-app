import { AccountSecurityPage } from '@/features/auth/pages/account-security-page';
import { requireServerAuthenticatedAdmin } from '@/lib/auth/server-session';

export default async function AccountSecurityRoute() {
  const admin = await requireServerAuthenticatedAdmin();
  return <AccountSecurityPage initialAdmin={admin} />;
}
