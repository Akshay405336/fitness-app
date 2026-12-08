import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Performs constant-time string comparison by hashing both inputs to a
 * fixed 32-byte digest before invoking `crypto.timingSafeEqual`, avoiding
 * length-dependent early-exit timing leaks.
 */
export function constantTimeEquals(a: string, b: string): boolean {
  const digestA = createHash('sha256').update(a, 'utf8').digest();
  const digestB = createHash('sha256').update(b, 'utf8').digest();
  return timingSafeEqual(digestA, digestB);
}
