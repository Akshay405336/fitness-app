import { ApiClientError } from '@/lib/api/api-error';

export function getQueryErrorMessage(
  error: unknown,
  fallback = 'An unexpected error occurred while loading data.',
): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}
