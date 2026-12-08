import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

export function formatDisplayDate(input: Date | string, pattern = 'MMM d, yyyy'): string {
  const date = typeof input === 'string' ? parseISO(input) : input;
  if (!isValid(date)) {
    return '—';
  }
  return format(date, pattern);
}

export function formatRelativeTime(input: Date | string): string {
  const date = typeof input === 'string' ? parseISO(input) : input;
  if (!isValid(date)) {
    return '—';
  }
  return formatDistanceToNow(date, { addSuffix: true });
}
