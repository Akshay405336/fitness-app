import { ThemeToggle } from '@/components/layout/theme-toggle';

import { LoginForm } from '../components/login-form';

interface LoginPageProps {
  redirectPath?: string | null;
}

export function LoginPage({ redirectPath }: LoginPageProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background p-4 sm:p-6">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <LoginForm redirectPath={redirectPath} />
    </div>
  );
}
