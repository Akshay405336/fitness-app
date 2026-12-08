import { type AdminProfile } from '@fitness/contracts';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { ACCESS_COOKIE_NAME } from '@/lib/auth/auth-constants';
import { callBackendAuth, extractSuccessData } from '@/lib/auth/bff-server';

/**
 * Authoritatively verifies the current administrator session against the NestJS API
 * and PostgreSQL from Server Components without mutating cookies.
 */
export async function getServerAuthenticatedAdmin(): Promise<AdminProfile | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (!accessToken) {
    return null;
  }

  try {
    const result = await callBackendAuth('/admin/auth/me', {
      method: 'GET',
      accessToken,
    });

    if (result.status !== 200) {
      return null;
    }

    return extractSuccessData<AdminProfile>(result.payload);
  } catch {
    return null;
  }
}

export async function requireServerAuthenticatedAdmin(): Promise<AdminProfile> {
  const admin = await getServerAuthenticatedAdmin();
  if (!admin) {
    redirect('/login');
  }
  return admin;
}
