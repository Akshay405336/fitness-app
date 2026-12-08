import { LoginPage } from '@/features/auth/pages/login-page';
import { isValidSafeRedirectPath } from '@/lib/auth/auth-constants';

interface LoginRouteProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginRoute({ searchParams }: LoginRouteProps) {
  const params = await searchParams;
  const redirectPath = params.next ? isValidSafeRedirectPath(params.next) : null;
  return <LoginPage redirectPath={redirectPath} />;
}
