export function ensureTrailingSlashRemoved(value: string): string {
  return value.replace(/\/+$/, '');
}
