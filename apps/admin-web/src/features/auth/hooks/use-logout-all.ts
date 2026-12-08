'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { ROUTES } from '@/config/routes.config';
import { queryKeys } from '@/lib/query/query-keys';

import { logoutAllAdmin } from '../api/auth.api';

export function useLogoutAll() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => logoutAllAdmin(),
    onSuccess: (result) => {
      queryClient.removeQueries({ queryKey: queryKeys.auth.all });
      queryClient.clear();
      toast.success(`Signed out of ${result.revokedSessions} active session(s)`);
      router.replace(ROUTES.LOGIN);
      router.refresh();
    },
  });
}
