'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { ROUTES } from '@/config/routes.config';
import { queryKeys } from '@/lib/query/query-keys';

import { revokeAdminSession } from '../api/auth.api';

export function useRevokeSession() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { sessionId: string; isCurrent: boolean }) => {
      const result = await revokeAdminSession(params.sessionId);
      return { ...result, isCurrent: params.isCurrent };
    },
    onSuccess: (result) => {
      if (result.isCurrent) {
        queryClient.removeQueries({ queryKey: queryKeys.auth.all });
        queryClient.clear();
        toast.success('Current session revoked');
        router.replace(ROUTES.LOGIN);
        router.refresh();
        return;
      }

      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.sessions() });
      toast.success('Session revoked successfully');
    },
  });
}
