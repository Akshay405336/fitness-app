import {
  type AdminLoginRequest,
  type AdminProfile,
  type AdminPublicAuthResponse,
  type AdminSessionsListResponse,
} from '@fitness/contracts';

import { bffClient } from '@/lib/api/client';

export async function loginAdmin(input: AdminLoginRequest): Promise<AdminPublicAuthResponse> {
  return bffClient.post<AdminPublicAuthResponse>('/auth/login', input, {
    skipAuthRefresh: true,
  });
}

export async function fetchCurrentAdmin(signal?: AbortSignal): Promise<AdminProfile> {
  return bffClient.get<AdminProfile>('/auth/me', { signal });
}

export async function logoutAdmin(): Promise<{ loggedOut: boolean }> {
  return bffClient.post<{ loggedOut: boolean }>('/auth/logout', undefined, {
    skipAuthRefresh: true,
  });
}

export async function logoutAllAdmin(): Promise<{ revokedSessions: number }> {
  return bffClient.post<{ revokedSessions: number }>('/auth/logout-all');
}

export async function fetchAdminSessions(signal?: AbortSignal): Promise<AdminSessionsListResponse> {
  return bffClient.get<AdminSessionsListResponse>('/auth/sessions', { signal });
}

export async function revokeAdminSession(sessionId: string): Promise<{ revokedSessionId: string }> {
  return bffClient.delete<{ revokedSessionId: string }>(
    `/auth/sessions/${encodeURIComponent(sessionId)}`,
  );
}
