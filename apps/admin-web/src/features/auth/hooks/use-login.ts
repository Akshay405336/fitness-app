'use client';

import { type AdminLoginRequest } from '@fitness/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { ROUTES } from '@/config/routes.config';
import { isValidSafeRedirectPath } from '@/lib/auth/auth-constants';
import { queryKeys } from '@/lib/query/query-keys';

import { loginAdmin } from '../api/auth.api';

export function useLogin(redirectPath?: string | null) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AdminLoginRequest) => loginAdmin(input),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me(), data.admin);
      toast.success(`Welcome back, ${data.admin.firstName}`);
      const safeTarget = redirectPath ? isValidSafeRedirectPath(redirectPath) : ROUTES.DASHBOARD;
      router.replace(safeTarget);
      router.refresh();
    },
  });
}
