'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { ROUTES } from '@/config/routes.config';
import { queryKeys } from '@/lib/query/query-keys';

import { logoutAdmin } from '../api/auth.api';

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => logoutAdmin(),
    onSettled: () => {
      queryClient.removeQueries({ queryKey: queryKeys.auth.all });
      queryClient.clear();
      toast.success('Signed out successfully');
      router.replace(ROUTES.LOGIN);
      router.refresh();
    },
  });
}
