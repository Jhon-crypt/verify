import { randomBytes } from 'crypto';

/**
 * Generate a random token for session identification
 * @returns A random token string
 */
export function generateToken(): string {
  return randomBytes(32).toString('hex');
} 