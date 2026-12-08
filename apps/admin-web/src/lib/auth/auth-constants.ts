export const ACCESS_COOKIE_NAME = 'fitness_admin_access';
export const REFRESH_COOKIE_NAME = 'fitness_admin_refresh';

export function isValidSafeRedirectPath(candidate: string | null | undefined): string {
  if (!candidate) {
    return '/dashboard';
  }
  const trimmed = candidate.trim();
  // Allow only relative same-origin paths starting with a single '/'.
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/dashboard';
  }
  if (trimmed === '/login' || trimmed.startsWith('/api/')) {
    return '/dashboard';
  }
  return trimmed;
}
