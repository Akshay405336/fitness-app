'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';

import { ROUTES } from '@/config/routes.config';
import { registerAuthFailureHandler } from '@/lib/api/client';
import { createQueryClient } from '@/lib/query/query-client';

interface QueryProviderProps {
  children: ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  const [queryClient] = useState(() => createQueryClient());
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    registerAuthFailureHandler(() => {
      queryClient.clear();
      if (pathname !== ROUTES.LOGIN) {
        router.replace(ROUTES.LOGIN);
        router.refresh();
      }
    });

    return () => {
      registerAuthFailureHandler(null);
    };
  }, [pathname, queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === 'development' ? <ReactQueryDevtools initialIsOpen={false} /> : null}
    </QueryClientProvider>
  );
}
