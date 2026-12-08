import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes.config';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
      <p className="text-xs font-semibold tracking-wider text-primary uppercase">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-foreground">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The requested route does not exist yet in the Phase 1 foundation.
      </p>
      <Button asChild className="mt-6">
        <Link href={ROUTES.DASHBOARD}>Return to Dashboard</Link>
      </Button>
    </div>
  );
}
